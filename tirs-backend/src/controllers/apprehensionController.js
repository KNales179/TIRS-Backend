const pool = require("../config/db");

const Apprehension = require("../models/Apprehension");
const ApprehensionViolation = require("../models/ApprehensionViolation");
const ApprehensionEnforcer = require("../models/ApprehensionEnforcer");
const AuditLog = require("../models/AuditLog");
const ApprehensionAssignment = require("../models/ApprehensionAssignment");
const Transaction = require("../models/Transaction");

const generateCode = require("../utils/generateCode");

async function updateVehicleStatus(connection, vehicleId, status) {
  if (!vehicleId) return;

  await connection.query(
    `UPDATE vehicles SET status = ? WHERE id = ?`,
    [status, vehicleId]
  );
}

async function validateDriverVehicle(connection, driverId, vehicleId) {
  if (!driverId || !vehicleId) return;

  const [rows] = await connection.query(
    `SELECT id FROM vehicles WHERE id = ? AND driver_id = ?`,
    [vehicleId, driverId]
  );

  if (rows.length === 0) {
    throw new Error("Selected vehicle does not belong to the selected driver");
  }
}

function validateViolator(data) {
  const violatorType = data.violator_type || "REGISTERED_DRIVER";

  if (violatorType === "UNREGISTERED_PERSON") {
    if (!data.unregistered_name || !String(data.unregistered_name).trim()) {
      throw new Error("Unregistered violator name is required");
    }

    return;
  }

  if (!data.driver_id) {
    throw new Error("Driver is required for registered/colorum violator");
  }
}

exports.createApprehension = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      driver_id,
      vehicle_id,
      unregistered_name,
      unregistered_contact,
      unregistered_address,
      apprehension_date,
      location,
      violator_type,
      violation_type_ids,
      enforcer_ids,
      commission_rate,
      status,
      remarks,
    } = req.body;

    validateViolator(req.body);

    if (!apprehension_date) {
      throw new Error("Apprehension date is required");
    }

    await validateDriverVehicle(connection, driver_id, vehicle_id);

    const apprehensionCode = generateCode("APP");
    const ticketNumber = generateCode("TICKET");

    const createdByAdminId = req.user?.id || req.user?.admin_id || null;

    const createResult = await Apprehension.create(
      {
        apprehension_code: apprehensionCode,
        ticket_number: ticketNumber,

        driver_id,
        vehicle_id,

        unregistered_name,
        unregistered_contact,
        unregistered_address,

        apprehension_date,
        location,
        violator_type: violator_type || "REGISTERED_DRIVER",

        total_penalty: 0,
        commission_rate: commission_rate || 0,
        status: status || "NEW",
        remarks,

        created_by_admin_id: createdByAdminId,
      },
      connection
    );

    const apprehensionId = createResult.insertId;

    const violationResult =
      await ApprehensionViolation.createManyFromViolationTypeIds(
        apprehensionId,
        violation_type_ids,
        connection
      );

    const totalPenalty = Number(violationResult.totalPenalty || 0);
    const rate = Number(commission_rate || 0);
    const totalCommission = totalPenalty * rate;

    await ApprehensionEnforcer.createManyFromEnforcerIds(
      apprehensionId,
      enforcer_ids,
      totalCommission,
      connection
    );

    await Apprehension.updateTotals(
      apprehensionId,
      {
        total_penalty: totalPenalty,
        commission_rate: rate,
      },
      connection
    );

    await AuditLog.create(
      {
        admin_id: createdByAdminId,
        module_name: "APPREHENSION",
        action_type: "CREATE",
        description: `Created apprehension ${ticketNumber}`,
      },
      connection
    );

    await connection.commit();

    const created = await Apprehension.findById(apprehensionId);
    const violations = await ApprehensionViolation.findByApprehensionId(
      apprehensionId
    );
    const enforcers = await ApprehensionEnforcer.findByApprehensionId(
      apprehensionId
    );

    res.status(201).json({
      success: true,
      message: "Apprehension created successfully",
      data: {
        ...created,
        violations,
        enforcers,
      },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.getApprehensions = async (req, res, next) => {
  try {
    const apprehensions = await Apprehension.findAll();

    const enrichedApprehensions = await Promise.all(
      apprehensions.map(async (apprehension) => {
        const violations = await ApprehensionViolation.findByApprehensionId(
          apprehension.id
        );

        const enforcers = await ApprehensionEnforcer.findByApprehensionId(
          apprehension.id
        );

        const processors = await ApprehensionAssignment.findByApprehensionId(
          apprehension.id
        );

        const transactions = await Transaction.findByApprehensionId(
          apprehension.id
        );

        return {
          ...apprehension,
          violations,
          enforcers,
          processors,
          transactions,
        };
      })
    );

    res.status(200).json({
      success: true,
      data: enrichedApprehensions,
    });
  } catch (err) {
    next(err);
  }
};

exports.getApprehensionById = async (req, res, next) => {
  try {
    const apprehension = await Apprehension.findById(req.params.id);

    if (!apprehension) {
      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    const violations = await ApprehensionViolation.findByApprehensionId(
      req.params.id
    );

    const enforcers = await ApprehensionEnforcer.findByApprehensionId(
      req.params.id
    );
    
    const processors = await ApprehensionAssignment.findByApprehensionId(
      req.params.id
    );

    const transactions = await Transaction.findByApprehensionId(req.params.id);

    res.status(200).json({
      success: true,
      data: {
        ...apprehension,
        violations,
        enforcers,
        processors,
        transactions,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getApprehensionsByDriver = async (req, res, next) => {
  try {
    const driverId = req.params.driverId;

    console.log("========== DEBUG getApprehensionsByDriver ==========");
    console.log("Requested driverId:", driverId);

    const [driverRows] = await pool.query(
      `SELECT id, driver_code, first_name, middle_name, last_name, classification
       FROM drivers
       WHERE id = ?`,
      [driverId]
    );

    console.log("Driver found:", driverRows);

    const [vehicleRows] = await pool.query(
      `SELECT id, vehicle_code, driver_id, plate_number, franchise_id, status
       FROM vehicles
       WHERE driver_id = ?`,
      [driverId]
    );

    console.log("Vehicles owned by driver:", vehicleRows);

    const [directRows] = await pool.query(
      `SELECT id, ticket_number, driver_id, vehicle_id, violator_type, status
       FROM apprehensions
       WHERE driver_id = ?
       ORDER BY apprehension_date DESC`,
      [driverId]
    );

    console.log("Apprehensions matched by driver_id:", directRows);

    const [vehicleMatchedRows] = await pool.query(
      `SELECT 
        apprehensions.id,
        apprehensions.ticket_number,
        apprehensions.driver_id,
        apprehensions.vehicle_id,
        apprehensions.violator_type,
        apprehensions.status,
        vehicles.driver_id AS vehicle_owner_driver_id,
        vehicles.plate_number
       FROM apprehensions
       LEFT JOIN vehicles ON vehicles.id = apprehensions.vehicle_id
       WHERE vehicles.driver_id = ?
       ORDER BY apprehensions.apprehension_date DESC`,
      [driverId]
    );

    console.log("Apprehensions matched by vehicle owner:", vehicleMatchedRows);

    const [allRowsForCheck] = await pool.query(
      `SELECT 
        apprehensions.id,
        apprehensions.ticket_number,
        apprehensions.driver_id,
        apprehensions.vehicle_id,
        apprehensions.unregistered_name,
        apprehensions.violator_type,
        apprehensions.status,
        vehicles.driver_id AS vehicle_owner_driver_id,
        vehicles.plate_number,
        TRIM(CONCAT(
          COALESCE(drivers.first_name, ''),
          ' ',
          COALESCE(drivers.middle_name, ''),
          ' ',
          COALESCE(drivers.last_name, ''),
          ' ',
          COALESCE(drivers.suffix, '')
        )) AS driver_name
       FROM apprehensions
       LEFT JOIN vehicles ON vehicles.id = apprehensions.vehicle_id
       LEFT JOIN drivers ON drivers.id = apprehensions.driver_id
       ORDER BY apprehensions.created_at DESC`
    );

    console.log("All apprehensions relationship check:", allRowsForCheck);

    const [matchedRows] = await pool.query(
      `SELECT DISTINCT apprehensions.*
       FROM apprehensions
       LEFT JOIN vehicles 
        ON vehicles.id = apprehensions.vehicle_id
       WHERE apprehensions.driver_id = ?
          OR vehicles.driver_id = ?
       ORDER BY apprehensions.apprehension_date DESC`,
      [driverId, driverId]
    );

    console.log("Final matched rows:", matchedRows);

    const enrichedApprehensions = await Promise.all(
      matchedRows.map(async (apprehension) => {
        const fullApprehension = await Apprehension.findById(apprehension.id);

        const violations = await ApprehensionViolation.findByApprehensionId(
          apprehension.id
        );

        const enforcers = await ApprehensionEnforcer.findByApprehensionId(
          apprehension.id
        );

        const processors = await ApprehensionAssignment.findByApprehensionId(
          apprehension.id
        );

        const transactions = await Transaction.findByApprehensionId(
          apprehension.id
        );

        console.log("Enriched apprehension:", {
          id: apprehension.id,
          ticket_number: fullApprehension?.ticket_number,
          driver_id: fullApprehension?.driver_id,
          vehicle_id: fullApprehension?.vehicle_id,
          plate_number: fullApprehension?.plate_number,
          violations,
          enforcers,
          transactions,
        });

        return {
          ...fullApprehension,
          violations,
          enforcers,
          processors,
          transactions,
        };
      })
    );

    console.log("Final enriched count:", enrichedApprehensions.length);
    console.log("========== END DEBUG getApprehensionsByDriver ==========");

    res.status(200).json({
      success: true,
      data: enrichedApprehensions,
    });
  } catch (err) {
    console.error("getApprehensionsByDriver DEBUG ERROR:", err);
    next(err);
  }
};

exports.getApprehensionsByEnforcer = async (req, res, next) => {
  try {
    const enforcerId = req.params.enforcerId;

    const baseApprehensions = await Apprehension.findAll();

    const enrichedApprehensions = await Promise.all(
      baseApprehensions.map(async (apprehension) => {
        const enforcers = await ApprehensionEnforcer.findByApprehensionId(
          apprehension.id
        );

        const isLinkedToEnforcer = enforcers.some(
          (item) => Number(item.enforcer_id) === Number(enforcerId)
        );

        if (!isLinkedToEnforcer) return null;

        const violations = await ApprehensionViolation.findByApprehensionId(
          apprehension.id
        );

        const processors = await ApprehensionAssignment.findByApprehensionId(
          apprehension.id
        );

        const transactions = await Transaction.findByApprehensionId(
          apprehension.id
        );

        return {
          ...apprehension,
          violations,
          enforcers,
          processors,
          transactions,
        };
      })
    );

    res.status(200).json({
      success: true,
      data: enrichedApprehensions.filter(Boolean),
    });
  } catch (err) {
    next(err);
  }
};

exports.startProcessingApprehension = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const apprehensionId = req.params.id;
    const adminId = req.user?.id || req.user?.admin_id || null;
    const { notes } = req.body;

    if (!adminId) {
      throw new Error("Authenticated admin not found");
    }

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    const existingAssignment =
    await ApprehensionAssignment.findByApprehensionAndAdmin(
      apprehensionId,
      adminId,
      connection
    );

    if (existingAssignment) {
      await connection.rollback();

    return res.status(400).json({
      success: false,
      message: "You are already processing this apprehension",
    });
    }

    await ApprehensionAssignment.create(
    {
        apprehension_id: apprehensionId,
        admin_id: adminId,
        notes: notes || "Started processing this apprehension",
    },
    connection
    );

    if (apprehension.status === "NEW") {
    await Apprehension.updateStatus(
        apprehensionId,
        "ON_PROCESS",
        connection
    );
    }

    await AuditLog.create(
    {
        admin_id: adminId,
        module_name: "APPREHENSION",
        action_type: "START_PROCESSING",
        description: `Started processing apprehension ${
        apprehension.ticket_number || apprehension.apprehension_code
        }`,
    },
    connection
    );

    await connection.commit();

    const updated = await Apprehension.findById(apprehensionId);
    const violations = await ApprehensionViolation.findByApprehensionId(
      apprehensionId
    );
    const enforcers = await ApprehensionEnforcer.findByApprehensionId(
      apprehensionId
    );
    const processors = await ApprehensionAssignment.findByApprehensionId(
      apprehensionId
    );

    res.status(200).json({
      success: true,
      message: "Apprehension processing started",
      data: {
        ...updated,
        violations,
        enforcers,
        processors,
      },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.updateApprehension = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const apprehensionId = req.params.id;
    const adminId = req.user?.id || req.user?.admin_id || null;

    const existing = await Apprehension.findById(apprehensionId);

    if (!existing) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    const {
      driver_id,
      vehicle_id,
      unregistered_name,
      unregistered_contact,
      unregistered_address,
      apprehension_date,
      location,
      violator_type,
      violation_type_ids,
      enforcer_ids,
      commission_rate,
      remarks,
    } = req.body;

    validateViolator(req.body);

    if (!apprehension_date) {
      throw new Error("Apprehension date is required");
    }

    if (!Array.isArray(violation_type_ids) || violation_type_ids.length === 0) {
      throw new Error("At least one violation type is required");
    }

    if (!Array.isArray(enforcer_ids) || enforcer_ids.length === 0) {
      throw new Error("At least one enforcer is required");
    }

    await validateDriverVehicle(connection, driver_id, vehicle_id);

    await ApprehensionViolation.deleteByApprehensionId(
      apprehensionId,
      connection
    );

    await ApprehensionEnforcer.deleteByApprehensionId(
      apprehensionId,
      connection
    );

    const violationResult =
      await ApprehensionViolation.createManyFromViolationTypeIds(
        apprehensionId,
        violation_type_ids,
        connection
      );

    const totalPenalty = Number(violationResult.totalPenalty || 0);
    const rate = Number(commission_rate || 0);
    const totalCommission = totalPenalty * rate;

    await ApprehensionEnforcer.createManyFromEnforcerIds(
      apprehensionId,
      enforcer_ids,
      totalCommission,
      connection
    );

    const finalViolatorType = violator_type || existing.violator_type;

    await Apprehension.update(
      apprehensionId,
      {
        driver_id:
          finalViolatorType === "UNREGISTERED_PERSON" ? null : driver_id,
        vehicle_id:
          finalViolatorType === "UNREGISTERED_PERSON" ? null : vehicle_id,

        unregistered_name:
          finalViolatorType === "UNREGISTERED_PERSON"
            ? unregistered_name
            : null,
        unregistered_contact:
          finalViolatorType === "UNREGISTERED_PERSON"
            ? unregistered_contact
            : null,
        unregistered_address:
          finalViolatorType === "UNREGISTERED_PERSON"
            ? unregistered_address
            : null,

        apprehension_date,
        location,
        violator_type: finalViolatorType,
        total_penalty: totalPenalty,
        commission_rate: rate,
        remarks,
      },
      connection
    );

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "APPREHENSION",
        action_type: "UPDATE",
        description: `Updated apprehension ${
          existing.ticket_number || existing.apprehension_code
        }`,
      },
      connection
    );

    await connection.commit();

    const updated = await Apprehension.findById(apprehensionId);

    const violations = await ApprehensionViolation.findByApprehensionId(
      apprehensionId
    );

    const enforcers = await ApprehensionEnforcer.findByApprehensionId(
      apprehensionId
    );

    let processors = [];

    try {
      const ApprehensionAssignment = require("../models/ApprehensionAssignment");

      processors = await ApprehensionAssignment.findByApprehensionId(
        apprehensionId
      );
    } catch {
      processors = [];
    }

    res.status(200).json({
      success: true,
      message: "Apprehension updated successfully",
      data: {
        ...updated,
        violations,
        enforcers,
        processors,
      },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.recordPayment = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const apprehensionId = req.params.id;
    const adminId = req.user?.id || req.user?.admin_id || null;

    const {
      amount_paid,
      payment_method,
      or_number,
      paid_at,
      remarks,
    } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (["PAID", "SETTLED", "DONE", "CANCELLED"].includes(apprehension.status)) {
      throw new Error(`Cannot record payment because apprehension is already ${apprehension.status}`);
    }

    const alreadyPaid = await Transaction.hasPaymentByApprehensionId(
      apprehensionId,
      connection
    );

    if (alreadyPaid) {
      throw new Error("Payment has already been recorded for this apprehension");
    }

    if (!or_number || !String(or_number).trim()) {
      throw new Error("OR number is required");
    }

    const amountPaid = Number(amount_paid || apprehension.total_penalty || 0);

    if (amountPaid <= 0) {
      throw new Error("Amount paid must be greater than 0");
    }

    const transactionCode = generateCode("TRX");

    await Transaction.create(
      {
        transaction_code: transactionCode,
        apprehension_id: apprehensionId,
        amount_paid: amountPaid,
        payment_method: payment_method || "CASH",
        or_number,
        action_taken: "PAYMENT_RECORDED",
        remarks,
        paid_at: paid_at || new Date(),
        created_by_admin_id: adminId,
      },
      connection
    );

    await Apprehension.updateStatus(apprehensionId, "PAID", connection);

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "APPREHENSION",
        action_type: "RECORD_PAYMENT",
        description: `Recorded payment for apprehension ${
          apprehension.ticket_number || apprehension.apprehension_code
        } with OR No. ${or_number}`,
      },
      connection
    );

    await connection.commit();

    const updated = await Apprehension.findById(apprehensionId);
    const transactions = await Transaction.findByApprehensionId(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Payment recorded successfully",
      data: {
        ...updated,
        transactions,
      },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.settleApprehension = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const apprehensionId = req.params.id;
    const adminId = req.user?.id || req.user?.admin_id || null;
    const { remarks, release_vehicle } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (apprehension.status !== "PAID") {
      throw new Error("Apprehension must be paid before it can be settled");
    }

    await Apprehension.updateStatus(apprehensionId, "SETTLED", connection);

    if (release_vehicle && apprehension.vehicle_id) {
      await updateVehicleStatus(connection, apprehension.vehicle_id, "REGISTERED");
    }

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "APPREHENSION",
        action_type: "SETTLE",
        description: `Settled apprehension ${
          apprehension.ticket_number || apprehension.apprehension_code
        }`,
      },
      connection
    );

    await connection.commit();

    const updated = await Apprehension.findById(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension settled successfully",
      data: updated,
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.impoundVehicle = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const apprehensionId = req.params.id;
    const adminId = req.user?.id || req.user?.admin_id || null;
    const { remarks } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (!apprehension.vehicle_id) {
      throw new Error("No vehicle connected to this apprehension");
    }

    await updateVehicleStatus(connection, apprehension.vehicle_id, "IMPOUNDED");

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "APPREHENSION",
        action_type: "IMPOUND_VEHICLE",
        description: `Marked vehicle as impounded for apprehension ${
          apprehension.ticket_number || apprehension.apprehension_code
        }${remarks ? ` - ${remarks}` : ""}`,
      },
      connection
    );

    await connection.commit();

    const updated = await Apprehension.findById(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Vehicle marked as impounded",
      data: updated,
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.cancelApprehension = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const apprehensionId = req.params.id;
    const adminId = req.user?.id || req.user?.admin_id || null;
    const { reason } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (["PAID", "SETTLED", "DONE"].includes(apprehension.status)) {
      throw new Error("Paid or settled apprehensions cannot be cancelled");
    }

    if (!reason || !String(reason).trim()) {
      throw new Error("Cancellation reason is required");
    }

    await Apprehension.updateStatus(apprehensionId, "CANCELLED", connection);

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "APPREHENSION",
        action_type: "CANCEL",
        description: `Cancelled apprehension ${
          apprehension.ticket_number || apprehension.apprehension_code
        }. Reason: ${reason}`,
      },
      connection
    );

    await connection.commit();

    const updated = await Apprehension.findById(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension cancelled successfully",
      data: updated,
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.disputeApprehension = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const apprehensionId = req.params.id;
    const adminId = req.user?.id || req.user?.admin_id || null;
    const { reason } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (["PAID", "SETTLED", "DONE", "CANCELLED"].includes(apprehension.status)) {
      throw new Error("This apprehension can no longer be disputed");
    }

    if (!reason || !String(reason).trim()) {
      throw new Error("Dispute reason is required");
    }

    await Apprehension.updateStatus(apprehensionId, "DISPUTED", connection);

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "APPREHENSION",
        action_type: "DISPUTE",
        description: `Marked apprehension ${
          apprehension.ticket_number || apprehension.apprehension_code
        } as disputed. Reason: ${reason}`,
      },
      connection
    );

    await connection.commit();

    const updated = await Apprehension.findById(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension marked as disputed",
      data: updated,
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};
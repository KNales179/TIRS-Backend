// controllers/apprehensionController.js

const mongoose = require("mongoose");

const Apprehension = require("../models/Apprehension");
const ApprehensionViolation = require("../models/ApprehensionViolation");
const ApprehensionEnforcer = require("../models/ApprehensionEnforcer");
const ApprehensionAssignment = require("../models/ApprehensionAssignment");
const Transaction = require("../models/Transaction");
const Vehicle = require("../models/Vehicle");

const AuditService = require("../services/auditService");
const generateCode = require("../utils/generateCode");

function getAdminId(req) {
  return req.user?.id || req.user?.admin_id || req.admin?.id || req.userId || null;
}

function cleanId(value) {
  return value ? String(value) : null;
}

function sameId(a, b) {
  return String(a || "") === String(b || "");
}

async function updateVehicleStatus(vehicleId, status, options = {}) {
  if (!vehicleId) return;

  await Vehicle.findByIdAndUpdate(
    vehicleId,
    { status },
    {
      session: options.session,
      runValidators: true,
    }
  );
}

async function validateDriverVehicle(driverId, vehicleId) {
  if (!driverId || !vehicleId) return;

  const vehicle = await Vehicle.findById(vehicleId);

  if (!vehicle || !sameId(vehicle.driver_id, driverId)) {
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

async function hydrateApprehension(apprehensionId) {
  const apprehension = await Apprehension.findRecordById(apprehensionId);

  if (!apprehension) return null;

  const [violations, enforcers, processors, transactions] = await Promise.all([
    ApprehensionViolation.findByApprehensionId(apprehensionId),
    ApprehensionEnforcer.findByApprehensionId(apprehensionId),
    ApprehensionAssignment.findByApprehensionId(apprehensionId),
    Transaction.findByApprehensionId(apprehensionId),
  ]);

  return {
    ...apprehension,
    violations,
    enforcers,
    processors,
    transactions,
  };
}

exports.createApprehension = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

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

    await validateDriverVehicle(driver_id, vehicle_id);

    const apprehensionCode = generateCode("APP");
    const ticketNumber = generateCode("TICKET");
    const createdByAdminId = getAdminId(req);

    const finalViolatorType = violator_type || "REGISTERED_DRIVER";
    const isUnregistered = finalViolatorType === "UNREGISTERED_PERSON";

    const createdRows = await Apprehension.create(
      [
        {
          apprehension_code: apprehensionCode,
          ticket_number: ticketNumber,

          driver_id: isUnregistered ? null : cleanId(driver_id),
          vehicle_id: isUnregistered ? null : cleanId(vehicle_id),

          unregistered_name: isUnregistered ? unregistered_name : null,
          unregistered_contact: isUnregistered ? unregistered_contact : null,
          unregistered_address: isUnregistered ? unregistered_address : null,

          apprehension_date,
          location,
          violator_type: finalViolatorType,

          total_penalty: 0,
          commission_rate: commission_rate || 0,
          status: status || "NEW",
          remarks,

          created_by_admin_id: createdByAdminId,
        },
      ],
      { session }
    );

    const apprehension = createdRows[0];
    const apprehensionId = apprehension._id;

    const violationResult =
      await ApprehensionViolation.createManyFromViolationTypeIds(
        apprehensionId,
        violation_type_ids,
        { session }
      );

    const totalPenalty = Number(violationResult.totalPenalty || 0);
    const rate = Number(commission_rate || 0);
    const totalCommission = totalPenalty * rate;

    await ApprehensionEnforcer.createManyFromEnforcerIds(
      apprehensionId,
      enforcer_ids,
      totalCommission,
      { session }
    );

    await Apprehension.updateTotals(
      apprehensionId,
      {
        total_penalty: totalPenalty,
        commission_rate: rate,
      },
      { session }
    );

    await session.commitTransaction();

    await AuditService.log({
      userId: createdByAdminId,
      action: "CREATE",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Created apprehension ${ticketNumber}`,
      ipAddress: req.ip,
    });

    const created = await hydrateApprehension(apprehensionId);

    res.status(201).json({
      success: true,
      message: "Apprehension created successfully",
      data: created,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

exports.getApprehensions = async (req, res, next) => {
  try {
    const apprehensions = await Apprehension.findAllRecords();

    const enrichedApprehensions = await Promise.all(
      apprehensions.map((apprehension) => hydrateApprehension(apprehension.id))
    );

    res.status(200).json({
      success: true,
      data: enrichedApprehensions.filter(Boolean),
    });
  } catch (err) {
    next(err);
  }
};

exports.getApprehensionById = async (req, res, next) => {
  try {
    const apprehension = await hydrateApprehension(req.params.id);

    if (!apprehension) {
      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    res.status(200).json({
      success: true,
      data: apprehension,
    });
  } catch (err) {
    next(err);
  }
};

exports.getApprehensionsByDriver = async (req, res, next) => {
  try {
    const apprehensions = await Apprehension.findByDriverId(req.params.driverId);

    const enrichedApprehensions = await Promise.all(
      apprehensions.map((apprehension) => hydrateApprehension(apprehension.id))
    );

    res.status(200).json({
      success: true,
      data: enrichedApprehensions.filter(Boolean),
    });
  } catch (err) {
    next(err);
  }
};

exports.getApprehensionsByEnforcer = async (req, res, next) => {
  try {
    const links = await ApprehensionEnforcer.findByEnforcerId(
      req.params.enforcerId
    );

    const apprehensionIds = [
      ...new Set(links.map((link) => String(link.apprehension_id))),
    ];

    const enrichedApprehensions = await Promise.all(
      apprehensionIds.map((id) => hydrateApprehension(id))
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
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const apprehensionId = req.params.id;
    const adminId = getAdminId(req);
    const { notes } = req.body;

    if (!adminId) {
      throw new Error("Authenticated admin not found");
    }

    const apprehension = await Apprehension.findById(apprehensionId).session(
      session
    );

    if (!apprehension) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    const existingAssignment =
      await ApprehensionAssignment.findByApprehensionAndAdmin(
        apprehensionId,
        adminId,
        { session }
      );

    if (existingAssignment) {
      await session.abortTransaction();

      return res.status(400).json({
        success: false,
        message: "You are already processing this apprehension",
      });
    }

    await ApprehensionAssignment.createAssignment(
      {
        apprehension_id: apprehensionId,
        admin_id: adminId,
        notes: notes || "Started processing this apprehension",
      },
      { session }
    );

    if (apprehension.status === "NEW") {
      await Apprehension.updateStatus(
        apprehensionId,
        "ON_PROCESS",
        { session }
      );
    }

    await session.commitTransaction();

    await AuditService.log({
      userId: adminId,
      action: "START_PROCESSING",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Started processing apprehension ${
        apprehension.ticket_number || apprehension.apprehension_code
      }`,
      ipAddress: req.ip,
    });

    const updated = await hydrateApprehension(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension processing started",
      data: updated,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};
exports.updateApprehension = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const apprehensionId = req.params.id;
    const adminId = getAdminId(req);

    const existing = await Apprehension.findById(apprehensionId).session(
      session
    );

    if (!existing) {
      await session.abortTransaction();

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

    await validateDriverVehicle(driver_id, vehicle_id);

    await ApprehensionViolation.deleteByApprehensionId(
      apprehensionId,
      { session }
    );

    await ApprehensionEnforcer.deleteByApprehensionId(
      apprehensionId,
      { session }
    );

    const violationResult =
      await ApprehensionViolation.createManyFromViolationTypeIds(
        apprehensionId,
        violation_type_ids,
        { session }
      );

    const totalPenalty = Number(violationResult.totalPenalty || 0);
    const rate = Number(commission_rate || 0);
    const totalCommission = totalPenalty * rate;

    await ApprehensionEnforcer.createManyFromEnforcerIds(
      apprehensionId,
      enforcer_ids,
      totalCommission,
      { session }
    );

    const finalViolatorType = violator_type || existing.violator_type;
    const isUnregistered = finalViolatorType === "UNREGISTERED_PERSON";

    await Apprehension.updateRecord(
      apprehensionId,
      {
        driver_id: isUnregistered ? null : cleanId(driver_id),
        vehicle_id: isUnregistered ? null : cleanId(vehicle_id),

        unregistered_name: isUnregistered ? unregistered_name : null,
        unregistered_contact: isUnregistered ? unregistered_contact : null,
        unregistered_address: isUnregistered ? unregistered_address : null,

        apprehension_date,
        location,
        violator_type: finalViolatorType,
        total_penalty: totalPenalty,
        commission_rate: rate,
        remarks,
      },
      { session }
    );

    await session.commitTransaction();

    await AuditService.log({
      userId: adminId,
      action: "UPDATE",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Updated apprehension ${
        existing.ticket_number || existing.apprehension_code
      }`,
      ipAddress: req.ip,
    });

    const updated = await hydrateApprehension(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension updated successfully",
      data: updated,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};
exports.recordPayment = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const apprehensionId = req.params.id;
    const adminId = getAdminId(req);

    const {
      amount_paid,
      payment_method,
      or_number,
      paid_at,
      remarks,
    } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId).session(
      session
    );

    if (!apprehension) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (["PAID", "SETTLED", "DONE", "CANCELLED"].includes(apprehension.status)) {
      throw new Error(
        `Cannot record payment because apprehension is already ${apprehension.status}`
      );
    }

    const alreadyPaid = await Transaction.hasPaymentByApprehensionId(
      apprehensionId,
      { session }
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
      [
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
      ],
      { session }
    );

    await Apprehension.updateStatus(apprehensionId, "PAID", { session });

    await session.commitTransaction();

    await AuditService.log({
      userId: adminId,
      action: "RECORD_PAYMENT",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Recorded payment for apprehension ${
        apprehension.ticket_number || apprehension.apprehension_code
      } with OR No. ${or_number}`,
      ipAddress: req.ip,
    });

    const updated = await hydrateApprehension(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Payment recorded successfully",
      data: updated,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

exports.settleApprehension = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const apprehensionId = req.params.id;
    const adminId = getAdminId(req);
    const { release_vehicle } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId).session(
      session
    );

    if (!apprehension) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (apprehension.status !== "PAID") {
      throw new Error("Apprehension must be paid before it can be settled");
    }

    await Apprehension.updateStatus(apprehensionId, "SETTLED", { session });

    if (release_vehicle && apprehension.vehicle_id) {
      await updateVehicleStatus(apprehension.vehicle_id, "REGISTERED", {
        session,
      });
    }

    await session.commitTransaction();

    await AuditService.log({
      userId: adminId,
      action: "SETTLE",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Settled apprehension ${
        apprehension.ticket_number || apprehension.apprehension_code
      }`,
      ipAddress: req.ip,
    });

    const updated = await hydrateApprehension(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension settled successfully",
      data: updated,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

exports.impoundVehicle = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const apprehensionId = req.params.id;
    const adminId = getAdminId(req);
    const { remarks } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId).session(
      session
    );

    if (!apprehension) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Apprehension not found",
      });
    }

    if (!apprehension.vehicle_id) {
      throw new Error("No vehicle connected to this apprehension");
    }

    await updateVehicleStatus(apprehension.vehicle_id, "IMPOUNDED", {
      session,
    });

    await session.commitTransaction();

    await AuditService.log({
      userId: adminId,
      action: "IMPOUND_VEHICLE",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Marked vehicle as impounded for apprehension ${
        apprehension.ticket_number || apprehension.apprehension_code
      }${remarks ? ` - ${remarks}` : ""}`,
      ipAddress: req.ip,
    });

    const updated = await hydrateApprehension(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Vehicle marked as impounded",
      data: updated,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

exports.cancelApprehension = async (req, res, next) => {
  try {
    const apprehensionId = req.params.id;
    const adminId = getAdminId(req);
    const { reason } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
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

    await Apprehension.updateStatus(apprehensionId, "CANCELLED");

    await AuditService.log({
      userId: adminId,
      action: "CANCEL",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Cancelled apprehension ${
        apprehension.ticket_number || apprehension.apprehension_code
      }. Reason: ${reason}`,
      ipAddress: req.ip,
    });

    const updated = await hydrateApprehension(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension cancelled successfully",
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.disputeApprehension = async (req, res, next) => {
  try {
    const apprehensionId = req.params.id;
    const adminId = getAdminId(req);
    const { reason } = req.body;

    const apprehension = await Apprehension.findById(apprehensionId);

    if (!apprehension) {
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

    await Apprehension.updateStatus(apprehensionId, "DISPUTED");

    await AuditService.log({
      userId: adminId,
      action: "DISPUTE",
      module: "APPREHENSION",
      recordId: apprehensionId,
      description: `Marked apprehension ${
        apprehension.ticket_number || apprehension.apprehension_code
      } as disputed. Reason: ${reason}`,
      ipAddress: req.ip,
    });

    const updated = await hydrateApprehension(apprehensionId);

    res.status(200).json({
      success: true,
      message: "Apprehension marked as disputed",
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};
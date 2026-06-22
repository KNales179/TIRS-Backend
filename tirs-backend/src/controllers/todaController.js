const pool = require("../config/db");
const Toda = require("../models/Toda");
const TodaOfficer = require("../models/TodaOfficer");
const TodaMember = require("../models/TodaMember");
const AuditLog = require("../models/AuditLog");

function getAdminId(req) {
  return req.user?.id || req.admin?.id || req.userId || null;
}

function generateTodaCode(id) {
  return `TODA-${String(id).padStart(5, "0")}`;
}

async function attachTodaDetails(toda) {
  if (!toda) return null;

  const [officers, members] = await Promise.all([
    TodaOfficer.findByTodaId(toda.id),
    TodaMember.findByTodaId(toda.id),
  ]);

  return {
    ...toda,
    officers,
    members,
  };
}

exports.createToda = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const adminId = getAdminId(req);

    const result = await Toda.create(
      {
        toda_code: null,
        name: req.body.name,
        barangay: req.body.barangay,
        status: req.body.status || "ACTIVE",
        created_by_admin_id: adminId,
      },
      connection
    );

    const todaId = result.insertId;
    const todaCode = generateTodaCode(todaId);

    await connection.query(
      `UPDATE todas SET toda_code = ? WHERE id = ?`,
      [todaCode, todaId]
    );

    const officers = req.body.officers || [];
    const members = req.body.members || [];

    for (const officer of officers) {
      if (!officer.full_name) continue;

      await TodaOfficer.create(
        {
          toda_id: todaId,
          position: officer.position,
          full_name: officer.full_name,
          contact_number: officer.contact_number || null,
          address: officer.address || null,
          status: officer.status || "ACTIVE",
        },
        connection
      );
    }

    for (const member of members) {
      if (!member.full_name) continue;

      await TodaMember.create(
        {
          toda_id: todaId,
          full_name: member.full_name,
          contact_number: member.contact_number || null,
          address: member.address || null,
          driver_id: member.driver_id || null,
          status: member.status || "ACTIVE",
        },
        connection
      );
    }

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "SETTINGS",
        action_type: "CREATE_TODA",
        description: `Created TODA ${req.body.name} under ${req.body.barangay}`,
      },
      connection
    );

    await connection.commit();

    const created = await attachTodaDetails(await Toda.findById(todaId));

    res.status(201).json({
      success: true,
      message: "TODA created successfully",
      data: created,
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.getAllTodas = async (req, res, next) => {
  try {
    const todas = await Toda.findAll();

    const withDetails = await Promise.all(
      todas.map((toda) => attachTodaDetails(toda))
    );

    res.status(200).json({
      success: true,
      data: withDetails,
    });
  } catch (err) {
    next(err);
  }
};

exports.getTodaById = async (req, res, next) => {
  try {
    const toda = await Toda.findById(req.params.id);

    if (!toda) {
      return res.status(404).json({
        success: false,
        message: "TODA not found",
      });
    }

    res.status(200).json({
      success: true,
      data: await attachTodaDetails(toda),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateToda = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const adminId = getAdminId(req);
    const existing = await Toda.findById(req.params.id);

    if (!existing) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "TODA not found",
      });
    }

    await Toda.update(
      req.params.id,
      {
        name: req.body.name,
        barangay: req.body.barangay,
        status: req.body.status || existing.status || "ACTIVE",
      },
      connection
    );

    if (Array.isArray(req.body.officers)) {
      await TodaOfficer.deleteByTodaId(req.params.id, connection);

      for (const officer of req.body.officers) {
        if (!officer.full_name) continue;

        await TodaOfficer.create(
          {
            toda_id: req.params.id,
            position: officer.position,
            full_name: officer.full_name,
            contact_number: officer.contact_number || null,
            address: officer.address || null,
            status: officer.status || "ACTIVE",
          },
          connection
        );
      }
    }

    if (Array.isArray(req.body.members)) {
      await TodaMember.deleteByTodaId(req.params.id, connection);

      for (const member of req.body.members) {
        if (!member.full_name) continue;

        await TodaMember.create(
          {
            toda_id: req.params.id,
            full_name: member.full_name,
            contact_number: member.contact_number || null,
            address: member.address || null,
            driver_id: member.driver_id || null,
            status: member.status || "ACTIVE",
          },
          connection
        );
      }
    }

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "SETTINGS",
        action_type: "UPDATE_TODA",
        description: `Updated TODA ${req.body.name}`,
      },
      connection
    );

    await connection.commit();

    const updated = await attachTodaDetails(await Toda.findById(req.params.id));

    res.status(200).json({
      success: true,
      message: "TODA updated successfully",
      data: updated,
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.deleteToda = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const adminId = getAdminId(req);
    const existing = await Toda.findById(req.params.id);

    if (!existing) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "TODA not found",
      });
    }

    await Toda.softDelete(req.params.id, connection);

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "SETTINGS",
        action_type: "DELETE_TODA",
        description: `Marked TODA ${existing.name} as inactive`,
      },
      connection
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "TODA marked as inactive",
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.addTodaMember = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const adminId = getAdminId(req);
    const toda = await Toda.findById(req.params.id);

    if (!toda) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "TODA not found",
      });
    }

    const result = await TodaMember.create(
      {
        toda_id: req.params.id,
        full_name: req.body.full_name,
        contact_number: req.body.contact_number || null,
        address: req.body.address || null,
        driver_id: req.body.driver_id || null,
        status: req.body.status || "ACTIVE",
      },
      connection
    );

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "SETTINGS",
        action_type: "ADD_TODA_MEMBER",
        description: `Added TODA member ${req.body.full_name} to ${toda.name}`,
      },
      connection
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "TODA member added successfully",
      data: {
        id: result.insertId,
      },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.deleteTodaMember = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const adminId = getAdminId(req);

    await TodaMember.softDelete(req.params.memberId, connection);

    await AuditLog.create(
      {
        admin_id: adminId,
        module_name: "SETTINGS",
        action_type: "DELETE_TODA_MEMBER",
        description: `Marked TODA member ID ${req.params.memberId} as inactive`,
      },
      connection
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "TODA member marked as inactive",
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};
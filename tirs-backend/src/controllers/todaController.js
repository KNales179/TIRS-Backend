// controllers/todaController.js

const mongoose = require("mongoose");

const Toda = require("../models/Toda");
const TodaOfficer = require("../models/TodaOfficer");
const TodaMember = require("../models/TodaMember");
const AuditService = require("../services/auditService");
const generateCode = require("../utils/generateCode");

function getAdminId(req) {
  return req.user?.id || req.admin?.id || req.userId || null;
}

async function attachTodaDetails(toda) {
  if (!toda) return null;

  const todaId = toda.id || toda._id;

  const [officers, members] = await Promise.all([
    TodaOfficer.findByTodaId(todaId),
    TodaMember.findByTodaId(todaId),
  ]);

  return {
    ...toda,
    officers,
    members,
  };
}

exports.createToda = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const adminId = getAdminId(req);
    const todaCode = generateCode("TODA");

    const createdTodas = await Toda.create(
      [
        {
          toda_code: todaCode,
          name: req.body.name,
          barangay: req.body.barangay,
          status: req.body.status || "ACTIVE",
          created_by_admin_id: adminId,
        },
      ],
      { session }
    );

    const toda = createdTodas[0];
    const officers = req.body.officers || [];
    const members = req.body.members || [];

    const officerDocs = officers
      .filter((officer) => officer.full_name)
      .map((officer) => ({
        toda_id: toda._id,
        position: officer.position || "OTHER",
        full_name: officer.full_name,
        contact_number: officer.contact_number || null,
        address: officer.address || null,
        status: officer.status || "ACTIVE",
      }));

    if (officerDocs.length > 0) {
      await TodaOfficer.insertMany(officerDocs, { session });
    }

    const memberDocs = members
      .filter((member) => member.full_name)
      .map((member) => ({
        toda_id: toda._id,
        full_name: member.full_name,
        contact_number: member.contact_number || null,
        address: member.address || null,
        driver_id: member.driver_id || null,
        status: member.status || "ACTIVE",
      }));

    if (memberDocs.length > 0) {
      await TodaMember.insertMany(memberDocs, { session });
    }

    await session.commitTransaction();

    await AuditService.log({
      userId: adminId,
      action: "CREATE_TODA",
      module: "SETTINGS",
      recordId: toda._id,
      description: `Created TODA ${req.body.name} under ${req.body.barangay}`,
      ipAddress: req.ip,
    });

    const created = await attachTodaDetails(await Toda.findRecordById(toda._id));

    res.status(201).json({
      success: true,
      message: "TODA created successfully",
      data: created,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

exports.getAllTodas = async (req, res, next) => {
  try {
    const todas = await Toda.findAllRecords();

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
    const toda = await Toda.findRecordById(req.params.id);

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
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const adminId = getAdminId(req);
    const existing = await Toda.findById(req.params.id);

    if (!existing) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "TODA not found",
      });
    }

    await Toda.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name,
        barangay: req.body.barangay,
        status: req.body.status || existing.status || "ACTIVE",
      },
      {
        session,
        runValidators: true,
      }
    );

    if (Array.isArray(req.body.officers)) {
      await TodaOfficer.deleteByTodaId(req.params.id, { session });

      const officerDocs = req.body.officers
        .filter((officer) => officer.full_name)
        .map((officer) => ({
          toda_id: req.params.id,
          position: officer.position || "OTHER",
          full_name: officer.full_name,
          contact_number: officer.contact_number || null,
          address: officer.address || null,
          status: officer.status || "ACTIVE",
        }));

      if (officerDocs.length > 0) {
        await TodaOfficer.insertMany(officerDocs, { session });
      }
    }

    if (Array.isArray(req.body.members)) {
      await TodaMember.deleteByTodaId(req.params.id, { session });

      const memberDocs = req.body.members
        .filter((member) => member.full_name)
        .map((member) => ({
          toda_id: req.params.id,
          full_name: member.full_name,
          contact_number: member.contact_number || null,
          address: member.address || null,
          driver_id: member.driver_id || null,
          status: member.status || "ACTIVE",
        }));

      if (memberDocs.length > 0) {
        await TodaMember.insertMany(memberDocs, { session });
      }
    }

    await session.commitTransaction();

    await AuditService.log({
      userId: adminId,
      action: "UPDATE_TODA",
      module: "SETTINGS",
      recordId: req.params.id,
      description: `Updated TODA ${req.body.name}`,
      ipAddress: req.ip,
    });

    const updated = await attachTodaDetails(await Toda.findRecordById(req.params.id));

    res.status(200).json({
      success: true,
      message: "TODA updated successfully",
      data: updated,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

exports.deleteToda = async (req, res, next) => {
  try {
    const adminId = getAdminId(req);
    const existing = await Toda.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "TODA not found",
      });
    }

    await Toda.softDelete(req.params.id);

    await AuditService.log({
      userId: adminId,
      action: "DELETE_TODA",
      module: "SETTINGS",
      recordId: req.params.id,
      description: `Marked TODA ${existing.name} as inactive`,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: "TODA marked as inactive",
    });
  } catch (err) {
    next(err);
  }
};

exports.addTodaMember = async (req, res, next) => {
  try {
    const adminId = getAdminId(req);
    const toda = await Toda.findById(req.params.id);

    if (!toda) {
      return res.status(404).json({
        success: false,
        message: "TODA not found",
      });
    }

    const member = await TodaMember.create({
      toda_id: req.params.id,
      full_name: req.body.full_name,
      contact_number: req.body.contact_number || null,
      address: req.body.address || null,
      driver_id: req.body.driver_id || null,
      status: req.body.status || "ACTIVE",
    });

    await AuditService.log({
      userId: adminId,
      action: "ADD_TODA_MEMBER",
      module: "SETTINGS",
      recordId: member._id,
      description: `Added TODA member ${req.body.full_name} to ${toda.name}`,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: "TODA member added successfully",
      data: {
        id: String(member._id),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteTodaMember = async (req, res, next) => {
  try {
    const adminId = getAdminId(req);

    await TodaMember.softDelete(req.params.memberId);

    await AuditService.log({
      userId: adminId,
      action: "DELETE_TODA_MEMBER",
      module: "SETTINGS",
      recordId: req.params.memberId,
      description: `Marked TODA member ID ${req.params.memberId} as inactive`,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: "TODA member marked as inactive",
    });
  } catch (err) {
    next(err);
  }
};
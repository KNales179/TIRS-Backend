const ViolationType = require("../models/ViolationType");

exports.createViolationType = async (req, res, next) => {
  try {
    const existing = await ViolationType.findByCode(req.body.violation_code);

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Violation code already exists",
      });
    }

    const result = await ViolationType.create(req.body);
    const created = await ViolationType.findById(result.insertId);

    res.status(201).json({
      success: true,
      message: "Violation type created successfully",
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllViolationTypes = async (req, res, next) => {
  try {
    const violationTypes = await ViolationType.findAll();

    res.status(200).json({
      success: true,
      data: violationTypes,
    });
  } catch (err) {
    next(err);
  }
};

exports.getViolationTypeById = async (req, res, next) => {
  try {
    const violationType = await ViolationType.findById(req.params.id);

    if (!violationType) {
      return res.status(404).json({
        success: false,
        message: "Violation type not found",
      });
    }

    res.status(200).json({
      success: true,
      data: violationType,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateViolationType = async (req, res, next) => {
  try {
    const violationType = await ViolationType.findById(req.params.id);

    if (!violationType) {
      return res.status(404).json({
        success: false,
        message: "Violation type not found",
      });
    }

    const existingCode = await ViolationType.findByCode(req.body.violation_code);

    if (existingCode && Number(existingCode.id) !== Number(req.params.id)) {
      return res.status(409).json({
        success: false,
        message: "Violation code already belongs to another violation type",
      });
    }

    await ViolationType.update(req.params.id, req.body);

    const updated = await ViolationType.findById(req.params.id);

    res.status(200).json({
      success: true,
      message: "Violation type updated successfully",
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteViolationType = async (req, res, next) => {
  try {
    const violationType = await ViolationType.findById(req.params.id);

    if (!violationType) {
      return res.status(404).json({
        success: false,
        message: "Violation type not found",
      });
    }

    await ViolationType.softDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Violation type marked as inactive",
    });
  } catch (err) {
    next(err);
  }
};
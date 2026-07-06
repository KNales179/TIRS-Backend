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

    const created = await ViolationType.create({
      violation_code: req.body.violation_code,
      name: req.body.name,
      group_name: req.body.group_name || null,
      offense_level: Number(req.body.offense_level || 1),
      penalty_amount: Number(req.body.penalty_amount || 0),
      status: req.body.status || "ACTIVE",
    });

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

    if (
      existingCode &&
      String(existingCode._id) !== String(req.params.id)
    ) {
      return res.status(409).json({
        success: false,
        message: "Violation code already belongs to another violation type",
      });
    }

    const updated = await ViolationType.findByIdAndUpdate(
      req.params.id,
      {
        violation_code: req.body.violation_code,
        name: req.body.name,
        group_name: req.body.group_name || null,
        offense_level: Number(req.body.offense_level || 1),
        penalty_amount: Number(req.body.penalty_amount || 0),
        status: req.body.status || "ACTIVE",
      },
      {
        new: true,
        runValidators: true,
      }
    );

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
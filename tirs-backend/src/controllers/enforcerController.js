// controllers/enforcerController.js

const Enforcer = require("../models/Enforcer");
const ApiResponse = require("../utils/apiResponse");
const generateCode = require("../utils/generateCode");
const AuditService = require("../services/auditService");

class EnforcerController {
  static async createEnforcer(req, res) {
    const enforcerCode = generateCode("ENF");

    const enforcer = await Enforcer.create({
      ...req.body,
      enforcer_code: enforcerCode,
      status: req.body.status || "ACTIVE",
    });

    await AuditService.log({
      userId: req.user.id,
      action: "CREATE",
      module: "ENFORCERS",
      recordId: enforcer._id,
      description: `Created enforcer ${enforcerCode}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(
      res,
      "Enforcer created successfully",
      {
        id: String(enforcer._id),
        enforcer_code: enforcerCode,
      },
      201
    );
  }

  static async getEnforcers(req, res) {
    const enforcers = await Enforcer.findAllRecords();

    return ApiResponse.success(
      res,
      "Enforcers fetched successfully",
      enforcers
    );
  }

  static async getEnforcerById(req, res) {
    const enforcer = await Enforcer.findRecordById(req.params.id);

    if (!enforcer) {
      return ApiResponse.error(res, "Enforcer not found", 404);
    }

    return ApiResponse.success(
      res,
      "Enforcer fetched successfully",
      enforcer
    );
  }

  static async updateEnforcer(req, res) {
    const enforcer = await Enforcer.findById(req.params.id);

    if (!enforcer) {
      return ApiResponse.error(res, "Enforcer not found", 404);
    }

    await Enforcer.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
      },
      {
        runValidators: true,
      }
    );

    await AuditService.log({
      userId: req.user.id,
      action: "UPDATE",
      module: "ENFORCERS",
      recordId: req.params.id,
      description: `Updated enforcer ${enforcer.enforcer_code}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(
      res,
      "Enforcer updated successfully"
    );
  }

  static async deleteEnforcer(req, res) {
    const enforcer = await Enforcer.findById(req.params.id);

    if (!enforcer) {
      return ApiResponse.error(res, "Enforcer not found", 404);
    }

    await Enforcer.softDelete(req.params.id);

    await AuditService.log({
      userId: req.user.id,
      action: "SOFT_DELETE",
      module: "ENFORCERS",
      recordId: req.params.id,
      description: `Soft deleted enforcer ${enforcer.enforcer_code}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(
      res,
      "Enforcer deleted successfully"
    );
  }
}

module.exports = EnforcerController;
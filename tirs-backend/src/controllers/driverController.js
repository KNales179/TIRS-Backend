const Driver = require("../models/Driver");
const ApiResponse = require("../utils/apiResponse");
const generateCode = require("../utils/generateCode");
const AuditService = require("../services/auditService");

class DriverController {
  static async createDriver(req, res) {
    const driverCode = generateCode("DRV");

    const result = await Driver.create({
      ...req.body,
      driver_code: driverCode,
    });

    await AuditService.log({
      userId: req.user.id,
      action: "CREATE",
      module: "DRIVERS",
      recordId: result.insertId,
      description: `Created driver ${driverCode}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(
      res,
      "Driver created successfully",
      {
        id: result.insertId,
        driver_code: driverCode,
      },
      201
    );
  }

  static async getDrivers(req, res) {
    const drivers = await Driver.findAll();

    return ApiResponse.success(
      res,
      "Drivers fetched successfully",
      drivers
    );
  }

  static async getDriverById(req, res) {
    const driver = await Driver.findById(req.params.id);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    return ApiResponse.success(
      res,
      "Driver fetched successfully",
      driver
    );
  }

  static async updateDriver(req, res) {
    const driver = await Driver.findById(req.params.id);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    await Driver.update(req.params.id, {
      ...driver,
      ...req.body,
    });

    await AuditService.log({
      userId: req.user.id,
      action: "UPDATE",
      module: "DRIVERS",
      recordId: req.params.id,
      description: `Updated driver ${driver.driver_code}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(
      res,
      "Driver updated successfully"
    );
  }

  static async deleteDriver(req, res) {
    const driver = await Driver.findById(req.params.id);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    await Driver.softDelete(req.params.id);

    await AuditService.log({
      userId: req.user.id,
      action: "SOFT_DELETE",
      module: "DRIVERS",
      recordId: req.params.id,
      description: `Soft deleted driver ${driver.driver_code}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(
      res,
      "Driver deleted successfully"
    );
  }
}

module.exports = DriverController;
//controllers/driverController.js
const Driver = require("../models/Driver");
const ApiResponse = require("../utils/apiResponse");
const generateCode = require("../utils/generateCode");
const AuditService = require("../services/auditService");
const pool = require("../config/db");
const Vehicle = require("../models/Vehicle");
const Franchise = require("../models/Franchise");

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

  static async addVehicleToDriver(req, res) {
    const driver = await Driver.findById(req.params.id);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      let franchiseId = null;

      if (req.body.franchise_number) {
        const franchiseCode = generateCode("FRN");

        const franchiseResult = await Franchise.create(
          {
            franchise_code: franchiseCode,
            driver_id: req.params.id,
            franchise_number: req.body.franchise_number,
            franchise_type: req.body.franchise_type || "REGULAR",
            toda_name: req.body.toda_name || null,
            route_area: req.body.route_area || null,
            registration_date: req.body.registration_date || null,
            expiry_date: req.body.expiry_date || null,
            status: "ACTIVE",
          },
          connection
        );

        franchiseId = franchiseResult.insertId;
      }

      const vehicleCode = generateCode("VEH");

      const vehicleResult = await Vehicle.create(
        {
          vehicle_code: vehicleCode,
          driver_id: req.params.id,
          franchise_id: franchiseId,
          plate_number: req.body.plate_number,
          motor_number: req.body.motor_number,
          chassis_number: req.body.chassis_number || null,
          model_make: req.body.model_make,
          color: req.body.color || null,
          status: franchiseId ? "REGISTERED" : req.body.status || "UNREGISTERED",
        },
        connection
      );

      await connection.commit();

      await AuditService.log({
        userId: req.user.id,
        action: "CREATE",
        module: "VEHICLES",
        recordId: vehicleResult.insertId,
        description: `Added vehicle ${vehicleCode} to driver ${driver.driver_code}`,
        ipAddress: req.ip,
      });

      const updatedDriver = await Driver.findById(req.params.id);

      return ApiResponse.success(
        res,
        "Vehicle added successfully",
        updatedDriver,
        201
      );
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async updateVehicle(req, res) {
    const driver = await Driver.findById(req.params.driverId);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    const vehicle = await Vehicle.findById(req.params.vehicleId);

    if (!vehicle || Number(vehicle.driver_id) !== Number(req.params.driverId)) {
      return ApiResponse.error(res, "Vehicle not found for this driver", 404);
    }

    await Vehicle.update(req.params.vehicleId, {
      franchise_id: vehicle.franchise_id,
      plate_number: req.body.plate_number ?? vehicle.plate_number,
      motor_number: req.body.motor_number ?? vehicle.motor_number,
      chassis_number: req.body.chassis_number ?? vehicle.chassis_number,
      model_make: req.body.model_make ?? vehicle.model_make,
      color: req.body.color ?? vehicle.color,
      status: req.body.status ?? vehicle.status,
    });

    await AuditService.log({
      userId: req.user.id,
      action: "UPDATE",
      module: "VEHICLES",
      recordId: req.params.vehicleId,
      description: `Updated vehicle ${vehicle.vehicle_code}`,
      ipAddress: req.ip,
    });

    const updatedDriver = await Driver.findById(req.params.driverId);

    return ApiResponse.success(
      res,
      "Vehicle updated successfully",
      updatedDriver
    );
  }

  static async addFranchiseToVehicle(req, res) {
    const driver = await Driver.findById(req.params.driverId);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    const vehicle = await Vehicle.findById(req.params.vehicleId);

    if (!vehicle || Number(vehicle.driver_id) !== Number(req.params.driverId)) {
      return ApiResponse.error(res, "Vehicle not found for this driver", 404);
    }

    if (vehicle.franchise_id) {
      return ApiResponse.error(res, "This vehicle already has a franchise", 400);
    }

    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const franchiseCode = generateCode("FRN");

      const franchiseResult = await Franchise.create(
        {
          franchise_code: franchiseCode,
          driver_id: req.params.driverId,
          franchise_number: req.body.franchise_number,
          franchise_type: req.body.franchise_type || "REGULAR",
          toda_name: req.body.toda_name || null,
          route_area: req.body.route_area || null,
          registration_date: req.body.registration_date || null,
          expiry_date: req.body.expiry_date || null,
          status: "ACTIVE",
        },
        connection
      );

      await Vehicle.update(
        req.params.vehicleId,
        {
          franchise_id: franchiseResult.insertId,
          plate_number: vehicle.plate_number,
          motor_number: vehicle.motor_number,
          chassis_number: vehicle.chassis_number,
          model_make: vehicle.model_make,
          color: vehicle.color,
          status: "REGISTERED",
        },
        connection
      );

      await connection.commit();

      await AuditService.log({
        userId: req.user.id,
        action: "CREATE",
        module: "FRANCHISES",
        recordId: franchiseResult.insertId,
        description: `Added franchise ${req.body.franchise_number} to vehicle ${vehicle.vehicle_code}`,
        ipAddress: req.ip,
      });

      const updatedDriver = await Driver.findById(req.params.driverId);

      return ApiResponse.success(
        res,
        "Franchise added to vehicle successfully",
        updatedDriver,
        201
      );
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async updateFranchise(req, res) {
    const driver = await Driver.findById(req.params.driverId);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    const franchise = await Franchise.findById(req.params.franchiseId);

    if (!franchise || Number(franchise.driver_id) !== Number(req.params.driverId)) {
      return ApiResponse.error(res, "Franchise not found for this driver", 404);
    }

    await Franchise.update(req.params.franchiseId, {
      franchise_number: req.body.franchise_number ?? franchise.franchise_number,
      franchise_type: req.body.franchise_type ?? franchise.franchise_type,
      toda_name: req.body.toda_name ?? franchise.toda_name,
      route_area: req.body.route_area ?? franchise.route_area,
      registration_date: req.body.registration_date ?? franchise.registration_date,
      expiry_date: req.body.expiry_date ?? franchise.expiry_date,
      status: req.body.status ?? franchise.status,
    });

    await AuditService.log({
      userId: req.user.id,
      action: "UPDATE",
      module: "FRANCHISES",
      recordId: req.params.franchiseId,
      description: `Updated franchise ${franchise.franchise_number}`,
      ipAddress: req.ip,
    });

    const updatedDriver = await Driver.findById(req.params.driverId);

    return ApiResponse.success(
      res,
      "Franchise updated successfully",
      updatedDriver
    );
  }
}

module.exports = DriverController;
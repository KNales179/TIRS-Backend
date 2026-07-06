// controllers/driverController.js

const mongoose = require("mongoose");

const Driver = require("../models/Driver");
const Vehicle = require("../models/Vehicle");
const Franchise = require("../models/Franchise");

const ApiResponse = require("../utils/apiResponse");
const generateCode = require("../utils/generateCode");
const AuditService = require("../services/auditService");

function sameId(a, b) {
  return String(a || "") === String(b || "");
}

class DriverController {
  static async createDriver(req, res) {
    const driverCode = generateCode("DRV");

    const driver = await Driver.create({
      ...req.body,
      driver_code: driverCode,
      classification: req.body.classification || "REGULAR",
      status: req.body.status || "ACTIVE",
    });

    await AuditService.log({
      userId: req.user.id,
      action: "CREATE",
      module: "DRIVERS",
      recordId: driver._id,
      description: `Created driver ${driverCode}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(
      res,
      "Driver created successfully",
      {
        id: String(driver._id),
        driver_code: driverCode,
      },
      201
    );
  }

  static async getDrivers(req, res) {
    const drivers = await Driver.findAllDetailed();

    return ApiResponse.success(
      res,
      "Drivers fetched successfully",
      drivers
    );
  }

  static async getDriverById(req, res) {
    const driver = await Driver.findDetailedById(req.params.id);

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

    await Driver.findByIdAndUpdate(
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

    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      let franchise = null;

      if (req.body.franchise_number) {
        const franchiseCode = generateCode("FRN");

        const createdFranchises = await Franchise.create(
          [
            {
              franchise_code: franchiseCode,
              driver_id: driver._id,
              franchise_number: req.body.franchise_number,
              franchise_type: req.body.franchise_type || "REGULAR",
              toda_name: req.body.toda_name || null,
              route_area: req.body.route_area || null,
              registration_date: req.body.registration_date || null,
              expiry_date: req.body.expiry_date || null,
              status: "ACTIVE",
            },
          ],
          { session }
        );

        franchise = createdFranchises[0];
      }

      const vehicleCode = generateCode("VEH");

      const createdVehicles = await Vehicle.create(
        [
          {
            vehicle_code: vehicleCode,
            driver_id: driver._id,
            franchise_id: franchise?._id || null,
            plate_number: req.body.plate_number,
            motor_number: req.body.motor_number,
            chassis_number: req.body.chassis_number || null,
            model_make: req.body.model_make,
            color: req.body.color || null,
            status: franchise ? "REGISTERED" : req.body.status || "UNREGISTERED",
          },
        ],
        { session }
      );

      const vehicle = createdVehicles[0];

      await session.commitTransaction();

      await AuditService.log({
        userId: req.user.id,
        action: "CREATE",
        module: "VEHICLES",
        recordId: vehicle._id,
        description: `Added vehicle ${vehicleCode} to driver ${driver.driver_code}`,
        ipAddress: req.ip,
      });

      const updatedDriver = await Driver.findDetailedById(req.params.id);

      return ApiResponse.success(
        res,
        "Vehicle added successfully",
        updatedDriver,
        201
      );
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  static async updateVehicle(req, res) {
    const driver = await Driver.findById(req.params.driverId);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    const vehicle = await Vehicle.findById(req.params.vehicleId);

    if (!vehicle || !sameId(vehicle.driver_id, req.params.driverId)) {
      return ApiResponse.error(res, "Vehicle not found for this driver", 404);
    }

    await Vehicle.findByIdAndUpdate(
      req.params.vehicleId,
      {
        plate_number: req.body.plate_number ?? vehicle.plate_number,
        motor_number: req.body.motor_number ?? vehicle.motor_number,
        chassis_number: req.body.chassis_number ?? vehicle.chassis_number,
        model_make: req.body.model_make ?? vehicle.model_make,
        color: req.body.color ?? vehicle.color,
        status: req.body.status ?? vehicle.status,
      },
      {
        runValidators: true,
      }
    );

    await AuditService.log({
      userId: req.user.id,
      action: "UPDATE",
      module: "VEHICLES",
      recordId: req.params.vehicleId,
      description: `Updated vehicle ${vehicle.vehicle_code}`,
      ipAddress: req.ip,
    });

    const updatedDriver = await Driver.findDetailedById(req.params.driverId);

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

    if (!vehicle || !sameId(vehicle.driver_id, req.params.driverId)) {
      return ApiResponse.error(res, "Vehicle not found for this driver", 404);
    }

    if (vehicle.franchise_id) {
      return ApiResponse.error(res, "This vehicle already has a franchise", 400);
    }

    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const franchiseCode = generateCode("FRN");

      const createdFranchises = await Franchise.create(
        [
          {
            franchise_code: franchiseCode,
            driver_id: driver._id,
            franchise_number: req.body.franchise_number,
            franchise_type: req.body.franchise_type || "REGULAR",
            toda_name: req.body.toda_name || null,
            route_area: req.body.route_area || null,
            registration_date: req.body.registration_date || null,
            expiry_date: req.body.expiry_date || null,
            status: "ACTIVE",
          },
        ],
        { session }
      );

      const franchise = createdFranchises[0];

      await Vehicle.findByIdAndUpdate(
        req.params.vehicleId,
        {
          franchise_id: franchise._id,
          status: "REGISTERED",
        },
        {
          session,
          runValidators: true,
        }
      );

      await session.commitTransaction();

      await AuditService.log({
        userId: req.user.id,
        action: "CREATE",
        module: "FRANCHISES",
        recordId: franchise._id,
        description: `Added franchise ${req.body.franchise_number} to vehicle ${vehicle.vehicle_code}`,
        ipAddress: req.ip,
      });

      const updatedDriver = await Driver.findDetailedById(req.params.driverId);

      return ApiResponse.success(
        res,
        "Franchise added to vehicle successfully",
        updatedDriver,
        201
      );
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  static async updateFranchise(req, res) {
    const driver = await Driver.findById(req.params.driverId);

    if (!driver) {
      return ApiResponse.error(res, "Driver not found", 404);
    }

    const franchise = await Franchise.findById(req.params.franchiseId);

    if (!franchise || !sameId(franchise.driver_id, req.params.driverId)) {
      return ApiResponse.error(res, "Franchise not found for this driver", 404);
    }

    await Franchise.findByIdAndUpdate(
      req.params.franchiseId,
      {
        franchise_number: req.body.franchise_number ?? franchise.franchise_number,
        franchise_type: req.body.franchise_type ?? franchise.franchise_type,
        toda_name: req.body.toda_name ?? franchise.toda_name,
        route_area: req.body.route_area ?? franchise.route_area,
        registration_date: req.body.registration_date ?? franchise.registration_date,
        expiry_date: req.body.expiry_date ?? franchise.expiry_date,
        status: req.body.status ?? franchise.status,
      },
      {
        runValidators: true,
      }
    );

    await AuditService.log({
      userId: req.user.id,
      action: "UPDATE",
      module: "FRANCHISES",
      recordId: req.params.franchiseId,
      description: `Updated franchise ${franchise.franchise_number}`,
      ipAddress: req.ip,
    });

    const updatedDriver = await Driver.findDetailedById(req.params.driverId);

    return ApiResponse.success(
      res,
      "Franchise updated successfully",
      updatedDriver
    );
  }
}

module.exports = DriverController;
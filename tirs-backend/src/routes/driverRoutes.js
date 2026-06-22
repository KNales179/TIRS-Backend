// routes/driverRoutes.js

const express = require("express");

const router = express.Router();

const DriverController = require("../controllers/driverController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");
const validateRequest = require("../middleware/validateRequest");
const {
  createVehicleValidator,
  updateVehicleValidator,
  createFranchiseValidator,
  updateFranchiseValidator,
} = require("../validators/vehicleValidator");

const {
  createDriverValidator,
  updateDriverValidator,
} = require("../validators/driverValidator");

// Add driver/profile
// Only SUPER_ADMIN and ADMIN can add data
router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  createDriverValidator,
  validateRequest,
  asyncHandler(DriverController.createDriver)
);

// View drivers/profiles
// STAFF and VIEWER can view but not modify
router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(DriverController.getDrivers)
);

router.get(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(DriverController.getDriverById)
);

// Edit driver/profile
// Only SUPER_ADMIN and ADMIN can edit data
router.put(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  updateDriverValidator,
  validateRequest,
  asyncHandler(DriverController.updateDriver)
);

// Delete/deactivate driver/profile
// Only SUPER_ADMIN and ADMIN can delete/deactivate data
router.delete(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(DriverController.deleteDriver)
);

router.post(
  "/:id/vehicles",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  createVehicleValidator,
  validateRequest,
  asyncHandler(DriverController.addVehicleToDriver)
);

router.put(
  "/:driverId/vehicles/:vehicleId",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  updateVehicleValidator,
  validateRequest,
  asyncHandler(DriverController.updateVehicle)
);

router.post(
  "/:driverId/vehicles/:vehicleId/franchise",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  createFranchiseValidator,
  validateRequest,
  asyncHandler(DriverController.addFranchiseToVehicle)
);

router.put(
  "/:driverId/franchises/:franchiseId",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  updateFranchiseValidator,
  validateRequest,
  asyncHandler(DriverController.updateFranchise)
);



module.exports = router;
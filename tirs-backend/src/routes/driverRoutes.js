const express = require("express");

const router = express.Router();

const DriverController = require("../controllers/driverController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");
const validateRequest = require("../middleware/validateRequest");

const {
  createDriverValidator,
  updateDriverValidator,
} = require("../validators/driverValidator");

router.post(
  "/",
  userAuth,
  roleAuth("admin", "staff"),
  createDriverValidator,
  validateRequest,
  asyncHandler(DriverController.createDriver)
);

router.get(
  "/",
  userAuth,
  roleAuth("admin", "staff", "enforcer", "viewer"),
  asyncHandler(DriverController.getDrivers)
);

router.get(
  "/:id",
  userAuth,
  roleAuth("admin", "staff", "enforcer", "viewer"),
  asyncHandler(DriverController.getDriverById)
);

router.put(
  "/:id",
  userAuth,
  roleAuth("admin", "staff"),
  updateDriverValidator,
  validateRequest,
  asyncHandler(DriverController.updateDriver)
);

router.delete(
  "/:id",
  userAuth,
  roleAuth("admin"),
  asyncHandler(DriverController.deleteDriver)
);

module.exports = router;
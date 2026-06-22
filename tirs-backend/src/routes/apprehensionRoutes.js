// routes/apprehensionRoutes.js

const express = require("express");

const router = express.Router();

const ApprehensionController = require("../controllers/apprehensionController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");

// Create apprehension
// STAFF, ADMIN, and SUPER_ADMIN can encode apprehensions
router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  asyncHandler(ApprehensionController.createApprehension)
);

// View all apprehensions
router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(ApprehensionController.getApprehensions)
);

// Start processing apprehension
router.put(
  "/:id/start-processing",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  asyncHandler(ApprehensionController.startProcessingApprehension)
);

// Save edit apprehension
router.put(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  asyncHandler(ApprehensionController.updateApprehension)
);

// Record payment
router.post(
  "/:id/payment",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  asyncHandler(ApprehensionController.recordPayment)
);

// Settle/release apprehension
router.put(
  "/:id/settle",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  asyncHandler(ApprehensionController.settleApprehension)
);

// Mark vehicle as impounded
router.put(
  "/:id/impound",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  asyncHandler(ApprehensionController.impoundVehicle)
);


// View apprehensions connected to one driver
router.get(
  "/driver/:driverId",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(ApprehensionController.getApprehensionsByDriver)
);

// View apprehensions connected to one enforcer
router.get(
  "/enforcer/:enforcerId",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(ApprehensionController.getApprehensionsByEnforcer)
);

// Cancel apprehension
router.put(
  "/:id/cancel",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(ApprehensionController.cancelApprehension)
);

// Dispute apprehension
router.put(
  "/:id/dispute",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  asyncHandler(ApprehensionController.disputeApprehension)
);

// View one apprehension
router.get(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(ApprehensionController.getApprehensionById)
);


module.exports = router;
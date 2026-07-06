// routes/apprehensionRoutes.js

const express = require("express");

const router = express.Router();

const ApprehensionController = require("../controllers/apprehensionController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");
const validateRequest = require("../middleware/validateRequest");

const {
  createApprehensionValidator,
  updateApprehensionValidator,
  apprehensionIdValidator,
  driverApprehensionsValidator,
  enforcerApprehensionsValidator,
  startProcessingValidator,
  recordPaymentValidator,
  settleApprehensionValidator,
  impoundVehicleValidator,
  cancelApprehensionValidator,
  disputeApprehensionValidator,
} = require("../validators/apprehensionValidator");

router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  createApprehensionValidator,
  validateRequest,
  asyncHandler(ApprehensionController.createApprehension)
);

router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(ApprehensionController.getApprehensions)
);

router.put(
  "/:id/start-processing",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  startProcessingValidator,
  validateRequest,
  asyncHandler(ApprehensionController.startProcessingApprehension)
);

router.put(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  updateApprehensionValidator,
  validateRequest,
  asyncHandler(ApprehensionController.updateApprehension)
);

router.post(
  "/:id/payment",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  recordPaymentValidator,
  validateRequest,
  asyncHandler(ApprehensionController.recordPayment)
);

router.put(
  "/:id/settle",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  settleApprehensionValidator,
  validateRequest,
  asyncHandler(ApprehensionController.settleApprehension)
);

router.put(
  "/:id/impound",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  impoundVehicleValidator,
  validateRequest,
  asyncHandler(ApprehensionController.impoundVehicle)
);

router.get(
  "/driver/:driverId",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  driverApprehensionsValidator,
  validateRequest,
  asyncHandler(ApprehensionController.getApprehensionsByDriver)
);

router.get(
  "/enforcer/:enforcerId",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  enforcerApprehensionsValidator,
  validateRequest,
  asyncHandler(ApprehensionController.getApprehensionsByEnforcer)
);

router.put(
  "/:id/cancel",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  cancelApprehensionValidator,
  validateRequest,
  asyncHandler(ApprehensionController.cancelApprehension)
);

router.put(
  "/:id/dispute",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  disputeApprehensionValidator,
  validateRequest,
  asyncHandler(ApprehensionController.disputeApprehension)
);

router.get(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  apprehensionIdValidator,
  validateRequest,
  asyncHandler(ApprehensionController.getApprehensionById)
);

module.exports = router;
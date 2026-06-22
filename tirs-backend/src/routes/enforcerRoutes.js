// routes/enforcerRoutes.js
const express = require("express");

const router = express.Router();

const EnforcerController = require("../controllers/enforcerController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");
const validateRequest = require("../middleware/validateRequest");

const {
  createEnforcerValidator,
  updateEnforcerValidator,
} = require("../validators/enforcerValidator");

// Add enforcer
router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  createEnforcerValidator,
  validateRequest,
  asyncHandler(EnforcerController.createEnforcer)
);

// View enforcers
router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(EnforcerController.getEnforcers)
);

// View one enforcer
router.get(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(EnforcerController.getEnforcerById)
);

// Edit enforcer
router.put(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  updateEnforcerValidator,
  validateRequest,
  asyncHandler(EnforcerController.updateEnforcer)
);

// Delete/deactivate enforcer
router.delete(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(EnforcerController.deleteEnforcer)
);

module.exports = router;
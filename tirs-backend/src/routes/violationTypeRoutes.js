// routes/violationTypeRoutes.js

const express = require("express");

const router = express.Router();

const ViolationTypeController = require("../controllers/violationTypeController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");
const validateRequest = require("../middleware/validateRequest");

const {
  createViolationTypeValidator,
  updateViolationTypeValidator,
} = require("../validators/violationTypeValidator");

// Add violation type
// Only SUPER_ADMIN and ADMIN can add data
router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  createViolationTypeValidator,
  validateRequest,
  asyncHandler(ViolationTypeController.createViolationType)
);

// View violation types
// STAFF and VIEWER can view but not modify
router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(ViolationTypeController.getAllViolationTypes)
);

// View one violation type
router.get(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(ViolationTypeController.getViolationTypeById)
);

// Edit violation type
// Only SUPER_ADMIN and ADMIN can edit data
router.put(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  updateViolationTypeValidator,
  validateRequest,
  asyncHandler(ViolationTypeController.updateViolationType)
);

// Delete/deactivate violation type
// Only SUPER_ADMIN and ADMIN can delete/deactivate data
router.delete(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(ViolationTypeController.deleteViolationType)
);

module.exports = router;
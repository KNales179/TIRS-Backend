const express = require("express");

const router = express.Router();

const SystemSettingController = require("../controllers/systemSettingController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");

router.get(
  "/commission-rate",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(SystemSettingController.getCommissionRate)
);

router.put(
  "/commission-rate",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(SystemSettingController.updateCommissionRate)
);

module.exports = router;
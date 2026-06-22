// routes/adminRoutes.js

const express = require("express");

const router = express.Router();

const AdminController = require("../controllers/adminController");
const asyncHandler = require("../middleware/asyncHandler");
const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");

router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN"),
  AdminController.createAdmin
);

router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  AdminController.getAdmins
);

router.put(
  "/me/profile",
  userAuth,
  asyncHandler(AdminController.updateOwnProfile)
);

router.put(
  "/me/password",
  userAuth,
  asyncHandler(AdminController.changeOwnPassword)
);

module.exports = router;
// routes/authRoutes.js

const express = require("express");

const router = express.Router();

const AuthController = require("../controllers/authController");

const userAuth = require("../middleware/userAuth");

router.post("/bootstrap-super-admin", AuthController.bootstrapSuperAdmin);

router.post("/login", AuthController.login);

router.post(
  "/complete-first-login",
  userAuth,
  AuthController.completeFirstLogin
);

router.get("/me", userAuth, AuthController.me);

module.exports = router;
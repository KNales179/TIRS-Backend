const express = require("express");

const router = express.Router();

const AuthController = require("../controllers/authController");

const userAuth = require("../middleware/userAuth");

router.post("/register", AuthController.register);

router.post("/login", AuthController.login);

router.get("/me", userAuth, AuthController.me);

module.exports = router;
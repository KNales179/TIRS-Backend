const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "1d",
    }
  );
};

class AuthController {
  static async register(req, res) {
    try {
      const {
        full_name,
        username,
        password,
        role,
      } = req.body;

      if (
        !full_name ||
        !username ||
        !password
      ) {
        return res.status(400).json({
          success: false,
          message: "Please complete all required fields",
        });
      }

      const existingUser = await User.findByUsername(username);

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "Username already exists",
        });
      }

      const password_hash = await bcrypt.hash(password, 10);

      await User.create({
        full_name,
        username,
        password_hash,
        role: role || "viewer",
      });

      return res.status(201).json({
        success: true,
        message: "User registered successfully",
      });
    } catch (error) {
        console.error("REGISTER ERROR:", error);

        return res.status(500).json({
          success: false,
          message: "Registration failed",
          error: error.message || String(error),
        });
      }
  }

  static async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: "Username and password are required",
        });
      }

      const user = await User.findByUsername(username);

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        });
      }

      const isMatch = await bcrypt.compare(
        password,
        user.password_hash
      );

      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        });
      }

      const token = generateToken(user);

      return res.status(200).json({
        success: true,
        message: "Login successful",
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          username: user.username,
          role: user.role,
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Login failed",
        error: error.message,
      });
    }
  }

  static async me(req, res) {
    try {
      return res.status(200).json({
        success: true,
        user: req.user,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to get user",
        error: error.message,
      });
    }
  }
}

module.exports = AuthController;
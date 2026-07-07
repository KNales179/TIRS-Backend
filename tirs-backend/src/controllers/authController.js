// controllers/authController.js

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const Admin = require("../models/Admin");
const generateCode = require("../utils/generateCode");

const getAdminId = (admin) => String(admin?._id || admin?.id);

const generateToken = (admin) => {
  return jwt.sign(
    {
      id: getAdminId(admin),
      username: admin.username,
      role: admin.role,
      must_change_password: admin.must_change_password,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    }
  );
};

class AuthController {
  static async bootstrapSuperAdmin(req, res) {
    try {
      const totalSuperAdmins = await Admin.countSuperAdmins();

      if (totalSuperAdmins > 0) {
        return res.status(403).json({
          success: false,
          message: "Super admin already exists",
        });
      }

      const username =
        process.env.DEFAULT_SUPER_ADMIN_USERNAME || "superadmin";

      const tempPassword =
        process.env.DEFAULT_SUPER_ADMIN_PASSWORD || "TIRS-SUPER-ADMIN-123";

      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      const adminCode = generateCode("ADM");

      await Admin.create({
        admin_code: adminCode,
        full_name: "Temporary Super Admin",
        username,
        email: null,
        password: hashedPassword,
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        must_change_password: true,
      });

      return res.status(201).json({
        success: true,
        message: "Bootstrap super admin created successfully",
        login: {
          username,
          temporary_password: tempPassword,
        },
      });
    } catch (error) {
      console.error("BOOTSTRAP SUPER ADMIN ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to bootstrap super admin",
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

      const admin = await Admin.findByUsername(username);

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        });
      }

      if (admin.status !== "ACTIVE") {
        return res.status(403).json({
          success: false,
          message: "Admin account is not active",
        });
      }

      const isMatch = await bcrypt.compare(password, admin.password);

      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        });
      }

      const token = generateToken(admin);

      return res.status(200).json({
        success: true,
        message: admin.must_change_password
          ? "Login successful. Password change required."
          : "Login successful",
        must_change_password: Boolean(admin.must_change_password),
        token,
        user: {
          id: getAdminId(admin),
          full_name: admin.full_name,
          username: admin.username,
          email: admin.email,
          role: admin.role,
        },
      });
    } catch (error) {
      console.error("LOGIN ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Login failed",
        error: error.message || String(error),
      });
    }
  }

  static async completeFirstLogin(req, res) {
    try {
      const { username, full_name, email, new_password } = req.body;

      if (!username || !full_name || !email || !new_password) {
        return res.status(400).json({
          success: false,
          message: "Username, full name, email, and new password are required",
        });
      }

      if (new_password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must be at least 8 characters",
        });
      }

      const existingUsername = await Admin.findByUsername(username);

      if (
        existingUsername &&
        String(existingUsername._id || existingUsername.id) !== String(req.user.id)
      ) {
        return res.status(400).json({
          success: false,
          message: "Username already exists",
        });
      }

      const hashedPassword = await bcrypt.hash(new_password, 10);

      const updateResult = await Admin.completeFirstLogin(req.user.id, {
        username: username.trim(),
        full_name: full_name.trim(),
        email: email.trim(),
        password: hashedPassword,
      });

      if (!updateResult.matchedCount) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found. Please login again.",
        });
      }

      const updatedAdmin = await Admin.findPublicById(req.user.id);

      return res.status(200).json({
        success: true,
        message: "First login setup completed successfully",
        user: updatedAdmin,
      });
    } catch (error) {
      console.error("COMPLETE FIRST LOGIN ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to complete first login",
        error: error.message || String(error),
      });
    }
  }

  static async me(req, res) {
    try {
      const admin = await Admin.findPublicById(req.user.id);

      return res.status(200).json({
        success: true,
        user: admin,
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
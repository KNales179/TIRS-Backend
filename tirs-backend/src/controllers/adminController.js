// controllers/adminController.js

const bcrypt = require("bcrypt");

const Admin = require("../models/Admin");
const generateCode = require("../utils/generateCode");

class AdminController {
  static async createAdmin(req, res) {
    try {
      const { username, temporary_password, role } = req.body;

      const creatorRole = req.user?.role;

      if (creatorRole !== "SUPER_ADMIN") {
        return res.status(403).json({
          success: false,
          message: "Only SUPER_ADMIN can create admin accounts",
        });
      }

      if (!username || !temporary_password || !role) {
        return res.status(400).json({
          success: false,
          message: "Username, temporary password, and role are required",
        });
      }

      if (!["SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid account role",
        });
      }

      if (temporary_password.length < 6) {
        return res.status(400).json({
          success: false,
          message: "Temporary password must be at least 6 characters",
        });
      }

      const existingAdmin = await Admin.findByUsername(username);

      if (existingAdmin) {
        return res.status(400).json({
          success: false,
          message: "Username already exists",
        });
      }

      const hashedPassword = await bcrypt.hash(temporary_password, 10);
      const adminCode = generateCode("ADM");

      const result = await Admin.create({
        admin_code: adminCode,
        full_name: "Pending Setup",
        username,
        email: null,
        password: hashedPassword,
        role,
        status: "ACTIVE",
        must_change_password: true,
        created_by: req.user.id,
      });

      return res.status(201).json({
        success: true,
        message: "Account created successfully",
        data: {
          id: String(result._id || result.id),
          admin_code: result.admin_code || adminCode,
          username: result.username,
          role: result.role,
          temporary_password,
          must_change_password: result.must_change_password,
        },
      });
    } catch (error) {
      console.error("CREATE ADMIN ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to create account",
        error: error.message || String(error),
      });
    }
  }

  static async getAdmins(req, res) {
    try {
      const admins = await Admin.findAll();

      return res.status(200).json({
        success: true,
        message: "Admins fetched successfully",
        data: admins,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to fetch admins",
        error: error.message,
      });
    }
  }

  static async updateOwnProfile(req, res) {
    try {
      const adminId = req.user.id;
      const { username, full_name, email } = req.body;

      if (!username || !full_name) {
        return res.status(400).json({
          success: false,
          message: "Username and full name are required",
        });
      }

      const existingUsername = await Admin.findByUsername(username);

      if (
        existingUsername &&
        String(existingUsername._id || existingUsername.id) !== String(adminId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Username already exists",
        });
      }

      await Admin.updateProfile(adminId, {
        username: username.trim(),
        full_name: full_name.trim(),
        email: email?.trim() || null,
      });

      const updated = await Admin.findById(adminId);

      return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: updated,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to update profile",
        error: error.message,
      });
    }
  }

  static async changeOwnPassword(req, res) {
    try {
      const adminId = req.user.id;
      const { current_password, new_password } = req.body;

      if (!current_password || !new_password) {
        return res.status(400).json({
          success: false,
          message: "Current password and new password are required",
        });
      }

      if (new_password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "New password must be at least 8 characters",
        });
      }

      const admin = await Admin.findByIdWithPassword(adminId);

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found",
        });
      }

      const passwordMatch = await bcrypt.compare(
        current_password,
        admin.password
      );

      if (!passwordMatch) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect",
        });
      }

      const hashedPassword = await bcrypt.hash(new_password, 10);

      await Admin.updateOwnPassword(adminId, hashedPassword);

      return res.status(200).json({
        success: true,
        message: "Password changed successfully",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to change password",
        error: error.message,
      });
    }
  }
}

module.exports = AdminController;
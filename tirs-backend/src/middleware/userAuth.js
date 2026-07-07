// middleware/userAuth.js

const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

const userAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No token provided or invalid token format",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const admin = await Admin.findPublicById(decoded.id);

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Admin account no longer exists. Please login again.",
      });
    }

    if (admin.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Admin account is not active",
      });
    }

    req.user = {
      id: String(admin._id || admin.id),
      admin_id: String(admin._id || admin.id),
      username: admin.username,
      full_name: admin.full_name,
      email: admin.email,
      role: admin.role,
      must_change_password: admin.must_change_password,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access. Please login again.",
      error: error.message,
    });
  }
};

module.exports = userAuth;
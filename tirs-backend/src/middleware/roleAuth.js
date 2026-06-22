// middleware/roleAuth.js

const roleAuth = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      const userRole = String(req.user?.role || "").toUpperCase();

      const normalizedAllowedRoles = allowedRoles.map((role) =>
        String(role).toUpperCase()
      );

      if (!userRole || !normalizedAllowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Role authorization failed",
        error: error.message,
      });
    }
  };
};

module.exports = roleAuth;
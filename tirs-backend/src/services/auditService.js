const AuditLog = require("../models/AuditLog");

class AuditService {
  static async log({
    userId,
    action,
    module,
    recordId = null,
    description = "",
    ipAddress = "",
  }) {
    try {
      await AuditLog.create({
        user_id: userId,
        action,
        module,
        record_id: recordId,
        description,
        ip_address: ipAddress,
      });
    } catch (error) {
      console.error("AUDIT LOG ERROR:", error.message);
    }
  }
}

module.exports = AuditService;
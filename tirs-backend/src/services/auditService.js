// services/auditService.js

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
        admin_id: userId || null,
        action_type: action,
        module_name: module,
        record_id: recordId ? String(recordId) : null,
        description,
        ip_address: ipAddress,
      });
    } catch (error) {
      console.error("AUDIT LOG ERROR:", error.message);
    }
  }
}

module.exports = AuditService;
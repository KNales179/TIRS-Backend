const pool = require("../config/db");

class AuditLog {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO audit_logs (
        user_id,
        action,
        module,
        record_id,
        description,
        ip_address
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.user_id,
        data.action,
        data.module,
        data.record_id,
        data.description,
        data.ip_address,
      ]
    );

    return result;
  }
}

module.exports = AuditLog;
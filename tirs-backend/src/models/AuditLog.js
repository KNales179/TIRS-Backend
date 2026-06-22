const pool = require("../config/db");

class AuditLog {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO audit_logs (
        admin_id,
        module_name,
        action_type,
        description
      ) VALUES (?, ?, ?, ?)`,
      [
        data.admin_id || null,
        data.module_name,
        data.action_type,
        data.description || null,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT 
        audit_logs.*,
        admins.full_name AS admin_name
       FROM audit_logs
       LEFT JOIN admins ON admins.id = audit_logs.admin_id
       ORDER BY audit_logs.created_at DESC`
    );

    return rows;
  }
}

module.exports = AuditLog;
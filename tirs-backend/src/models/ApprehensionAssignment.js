const pool = require("../config/db");

class ApprehensionAssignment {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO apprehension_assignments (
        apprehension_id,
        admin_id,
        notes
      ) VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
        notes = VALUES(notes)`,
      [data.apprehension_id, data.admin_id, data.notes || null]
    );

    return result;
  }

  static async findByApprehensionId(apprehensionId) {
    const [rows] = await pool.query(
      `SELECT 
        apprehension_assignments.*,
        admins.full_name AS admin_name,
        admins.role AS admin_role
       FROM apprehension_assignments
       LEFT JOIN admins ON admins.id = apprehension_assignments.admin_id
       WHERE apprehension_assignments.apprehension_id = ?
       ORDER BY apprehension_assignments.assigned_at ASC`,
      [apprehensionId]
    );

    return rows;
  }

  static async countByApprehensionId(apprehensionId, connection = pool) {
    const [rows] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM apprehension_assignments
       WHERE apprehension_id = ?`,
      [apprehensionId]
    );

    return rows[0].total;
  }

  static async findByApprehensionAndAdmin(apprehensionId, adminId, connection = pool) {
    const [rows] = await connection.query(
      `SELECT * 
       FROM apprehension_assignments 
       WHERE apprehension_id = ? AND admin_id = ?
       LIMIT 1`,
      [apprehensionId, adminId]
    );

    return rows[0];
  }
}

module.exports = ApprehensionAssignment;
const pool = require("../config/db");

class SystemSetting {
  static async findByKey(key) {
    const [rows] = await pool.query(
      `SELECT * FROM system_settings WHERE setting_key = ?`,
      [key]
    );

    return rows[0];
  }

  static async upsert(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO system_settings (
        setting_key,
        setting_value,
        description,
        updated_by_admin_id
      ) VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        setting_value = VALUES(setting_value),
        description = VALUES(description),
        updated_by_admin_id = VALUES(updated_by_admin_id)`,
      [
        data.setting_key,
        data.setting_value,
        data.description || null,
        data.updated_by_admin_id || null,
      ]
    );

    return result;
  }
}

module.exports = SystemSetting;
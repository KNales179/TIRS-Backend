const pool = require("../config/db");

class TodaOfficer {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO toda_officers (
        toda_id,
        position,
        full_name,
        contact_number,
        address,
        status
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.toda_id,
        data.position,
        data.full_name,
        data.contact_number || null,
        data.address || null,
        data.status || "ACTIVE",
      ]
    );

    return result;
  }

  static async findByTodaId(todaId) {
    const [rows] = await pool.query(
      `SELECT * FROM toda_officers WHERE toda_id = ? ORDER BY id ASC`,
      [todaId]
    );

    return rows;
  }

  static async deleteByTodaId(todaId, connection = pool) {
    const [result] = await connection.query(
      `DELETE FROM toda_officers WHERE toda_id = ?`,
      [todaId]
    );

    return result;
  }
}

module.exports = TodaOfficer;
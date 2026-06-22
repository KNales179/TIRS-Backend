const pool = require("../config/db");

class TodaMember {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO toda_members (
        toda_id,
        full_name,
        contact_number,
        address,
        driver_id,
        status
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.toda_id,
        data.full_name,
        data.contact_number || null,
        data.address || null,
        data.driver_id || null,
        data.status || "ACTIVE",
      ]
    );

    return result;
  }

  static async findByTodaId(todaId) {
    const [rows] = await pool.query(
      `SELECT * FROM toda_members WHERE toda_id = ? ORDER BY full_name ASC`,
      [todaId]
    );

    return rows;
  }

  static async deleteByTodaId(todaId, connection = pool) {
    const [result] = await connection.query(
      `DELETE FROM toda_members WHERE toda_id = ?`,
      [todaId]
    );

    return result;
  }

  static async softDelete(id, connection = pool) {
    const [result] = await connection.query(
      `UPDATE toda_members SET status = 'INACTIVE' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = TodaMember;
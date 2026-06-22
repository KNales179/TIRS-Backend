const pool = require("../config/db");

class Enforcer {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO enforcers (
        enforcer_code,
        first_name,
        middle_name,
        last_name,
        suffix,
        contact_number,
        address,
        photo_url,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.enforcer_code,
        data.first_name,
        data.middle_name || null,
        data.last_name,
        data.suffix || null,
        data.contact_number || null,
        data.address || null,
        data.photo_url || null,
        data.status || "ACTIVE",
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT * FROM enforcers ORDER BY created_at DESC`
    );

    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT * FROM enforcers WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async update(id, data) {
    const [result] = await pool.query(
      `UPDATE enforcers SET
        first_name = ?,
        middle_name = ?,
        last_name = ?,
        suffix = ?,
        contact_number = ?,
        address = ?,
        photo_url = ?,
        status = ?
      WHERE id = ?`,
      [
        data.first_name,
        data.middle_name || null,
        data.last_name,
        data.suffix || null,
        data.contact_number || null,
        data.address || null,
        data.photo_url || null,
        data.status || "ACTIVE",
        id,
      ]
    );

    return result;
  }

  static async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE enforcers SET status = 'INACTIVE' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = Enforcer;
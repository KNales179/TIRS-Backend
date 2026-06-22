const pool = require("../config/db");

class Franchise {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO franchises (
        franchise_code,
        driver_id,
        franchise_number,
        franchise_type,
        toda_name,
        route_area,
        registration_date,
        expiry_date,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.franchise_code,
        data.driver_id,
        data.franchise_number,
        data.franchise_type || "REGULAR",
        data.toda_name || null,
        data.route_area || null,
        data.registration_date || null,
        data.expiry_date || null,
        data.status || "ACTIVE",
      ]
    );

    return result;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT * FROM franchises WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async update(id, data, connection = pool) {
    const [result] = await connection.query(
      `UPDATE franchises SET
        franchise_number = ?,
        franchise_type = ?,
        toda_name = ?,
        route_area = ?,
        registration_date = ?,
        expiry_date = ?,
        status = ?
      WHERE id = ?`,
      [
        data.franchise_number,
        data.franchise_type || "REGULAR",
        data.toda_name || null,
        data.route_area || null,
        data.registration_date || null,
        data.expiry_date || null,
        data.status || "ACTIVE",
        id,
      ]
    );

    return result;
  }

  static async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE franchises SET status = 'SUSPENDED' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = Franchise;
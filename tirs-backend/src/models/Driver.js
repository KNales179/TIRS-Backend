const pool = require("../config/db");

class Driver {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO drivers (
        driver_code,
        first_name,
        middle_name,
        last_name,
        suffix,
        birth_date,
        gender,
        contact_number,
        address,
        license_number,
        license_expiry,
        profile_photo,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.driver_code,
        data.first_name,
        data.middle_name || null,
        data.last_name,
        data.suffix || null,
        data.birth_date || null,
        data.gender || null,
        data.contact_number || null,
        data.address || null,
        data.license_number || null,
        data.license_expiry || null,
        data.profile_photo || null,
        data.status || "active",
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT * FROM drivers ORDER BY created_at DESC`
    );

    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT * FROM drivers WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async update(id, data) {
    const [result] = await pool.query(
      `UPDATE drivers SET
        first_name = ?,
        middle_name = ?,
        last_name = ?,
        suffix = ?,
        birth_date = ?,
        gender = ?,
        contact_number = ?,
        address = ?,
        license_number = ?,
        license_expiry = ?,
        profile_photo = ?,
        status = ?
      WHERE id = ?`,
      [
        data.first_name,
        data.middle_name || null,
        data.last_name,
        data.suffix || null,
        data.birth_date || null,
        data.gender || null,
        data.contact_number || null,
        data.address || null,
        data.license_number || null,
        data.license_expiry || null,
        data.profile_photo || null,
        data.status || "active",
        id,
      ]
    );

    return result;
  }

  static async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE drivers SET status = 'suspended' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = Driver;
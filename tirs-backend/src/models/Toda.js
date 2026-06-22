const pool = require("../config/db");

class Toda {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO todas (
        toda_code,
        name,
        barangay,
        status,
        created_by_admin_id
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        data.toda_code,
        data.name,
        data.barangay,
        data.status || "ACTIVE",
        data.created_by_admin_id || null,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT * FROM todas ORDER BY barangay ASC, name ASC`
    );

    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT * FROM todas WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async update(id, data, connection = pool) {
    const [result] = await connection.query(
      `UPDATE todas SET
        name = ?,
        barangay = ?,
        status = ?
      WHERE id = ?`,
      [
        data.name,
        data.barangay,
        data.status || "ACTIVE",
        id,
      ]
    );

    return result;
  }

  static async softDelete(id, connection = pool) {
    const [result] = await connection.query(
      `UPDATE todas SET status = 'INACTIVE' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = Toda;
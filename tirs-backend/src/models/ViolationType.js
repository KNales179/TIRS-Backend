const pool = require("../config/db");

class ViolationType {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO violation_types (
        violation_code,
        name,
        group_name,
        offense_level,
        penalty_amount,
        status
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.violation_code,
        data.name,
        data.group_name || null,
        data.offense_level || 1,
        data.penalty_amount || 0,
        data.status || "ACTIVE",
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT * FROM violation_types ORDER BY violation_code ASC`
    );

    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT * FROM violation_types WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async findByCode(code) {
    const [rows] = await pool.query(
      `SELECT * FROM violation_types WHERE violation_code = ?`,
      [code]
    );

    return rows[0];
  }

  static async update(id, data) {
    const [result] = await pool.query(
      `UPDATE violation_types SET
        violation_code = ?,
        name = ?,
        group_name = ?,
        offense_level = ?,
        penalty_amount = ?,
        status = ?
      WHERE id = ?`,
      [
        data.violation_code,
        data.name,
        data.group_name || null,
        data.offense_level || 1,
        data.penalty_amount || 0,
        data.status || "ACTIVE",
        id,
      ]
    );

    return result;
  }

  static async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE violation_types SET status = 'INACTIVE' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = ViolationType;
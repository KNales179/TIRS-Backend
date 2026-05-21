const pool = require("../config/db");

class ViolationType {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO violation_types (
        name,
        description,
        default_penalty_amount
      ) VALUES (?, ?, ?)`,
      [
        data.name,
        data.description,
        data.default_penalty_amount,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(`SELECT * FROM violation_types`);
    return rows;
  }
}

module.exports = ViolationType;
const pool = require("../config/db");

class Violation {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO violations (
        violation_number,
        driver_id,
        franchise_id,
        vehicle_id,
        enforcer_id,
        violation_type_id,
        violation_date,
        violation_time,
        location,
        description,
        penalty_amount,
        remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.violation_number,
        data.driver_id,
        data.franchise_id,
        data.vehicle_id,
        data.enforcer_id,
        data.violation_type_id,
        data.violation_date,
        data.violation_time,
        data.location,
        data.description,
        data.penalty_amount,
        data.remarks,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(`
      SELECT
        violations.*,
        drivers.first_name,
        drivers.last_name,
        violation_types.name AS violation_type
      FROM violations
      LEFT JOIN drivers ON drivers.id = violations.driver_id
      LEFT JOIN violation_types
        ON violation_types.id = violations.violation_type_id
    `);

    return rows;
  }
}

module.exports = Violation;
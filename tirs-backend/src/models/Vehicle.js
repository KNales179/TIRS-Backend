const pool = require("../config/db");

class Vehicle {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO vehicles (
        franchise_id,
        plate_number,
        body_number,
        motor_number,
        chassis_number,
        make,
        model,
        year_model,
        color,
        or_number,
        cr_number,
        registration_expiry
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.franchise_id,
        data.plate_number,
        data.body_number,
        data.motor_number,
        data.chassis_number,
        data.make,
        data.model,
        data.year_model,
        data.color,
        data.or_number,
        data.cr_number,
        data.registration_expiry,
      ]
    );

    return result;
  }
}

module.exports = Vehicle;
const pool = require("../config/db");

class Vehicle {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO vehicles (
        vehicle_code,
        driver_id,
        franchise_id,
        plate_number,
        motor_number,
        chassis_number,
        model_make,
        color,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.vehicle_code,
        data.driver_id,
        data.franchise_id || null,
        data.plate_number || null,
        data.motor_number || null,
        data.chassis_number || null,
        data.model_make || null,
        data.color || null,
        data.status || "UNREGISTERED",
      ]
    );

    return result;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT * FROM vehicles WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async findByDriverId(driverId) {
    const [rows] = await pool.query(
      `SELECT * FROM vehicles WHERE driver_id = ? ORDER BY created_at DESC`,
      [driverId]
    );

    return rows;
  }

  static async update(id, data, connection = pool) {
    const [result] = await connection.query(
      `UPDATE vehicles SET
        franchise_id = ?,
        plate_number = ?,
        motor_number = ?,
        chassis_number = ?,
        model_make = ?,
        color = ?,
        status = ?
      WHERE id = ?`,
      [
        data.franchise_id || null,
        data.plate_number || null,
        data.motor_number || null,
        data.chassis_number || null,
        data.model_make || null,
        data.color || null,
        data.status || "UNREGISTERED",
        id,
      ]
    );

    return result;
  }

  static async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE vehicles SET status = 'INACTIVE' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = Vehicle;
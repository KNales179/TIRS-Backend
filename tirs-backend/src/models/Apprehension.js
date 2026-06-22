const pool = require("../config/db");

class Apprehension {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO apprehensions (
        apprehension_code,
        ticket_number,
        driver_id,
        vehicle_id,
        unregistered_name,
        unregistered_contact,
        unregistered_address,
        apprehension_date,
        location,
        violator_type,
        total_penalty,
        commission_rate,
        status,
        remarks,
        created_by_admin_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.apprehension_code,
        data.ticket_number,
        data.driver_id || null,
        data.vehicle_id || null,
        data.unregistered_name || null,
        data.unregistered_contact || null,
        data.unregistered_address || null,
        data.apprehension_date,
        data.location || null,
        data.violator_type || "REGISTERED_DRIVER",
        data.total_penalty || 0,
        data.commission_rate || 0,
        data.status || "NEW",
        data.remarks || null,
        data.created_by_admin_id || null,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT 
        apprehensions.*,
        TRIM(CONCAT(
          COALESCE(drivers.first_name, ''),
          ' ',
          COALESCE(drivers.middle_name, ''),
          ' ',
          COALESCE(drivers.last_name, ''),
          ' ',
          COALESCE(drivers.suffix, '')
        )) AS driver_name,
        drivers.classification,
        vehicles.plate_number
       FROM apprehensions
       LEFT JOIN drivers ON drivers.id = apprehensions.driver_id
       LEFT JOIN vehicles ON vehicles.id = apprehensions.vehicle_id
       ORDER BY apprehensions.created_at DESC`
    );

    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT 
        apprehensions.*,
        TRIM(CONCAT(
          COALESCE(drivers.first_name, ''),
          ' ',
          COALESCE(drivers.middle_name, ''),
          ' ',
          COALESCE(drivers.last_name, ''),
          ' ',
          COALESCE(drivers.suffix, '')
        )) AS driver_name,
        drivers.classification,
        vehicles.plate_number
       FROM apprehensions
       LEFT JOIN drivers ON drivers.id = apprehensions.driver_id
       LEFT JOIN vehicles ON vehicles.id = apprehensions.vehicle_id
       WHERE apprehensions.id = ?`,
      [id]
    );

    return rows[0];
  }

  static async findByDriverId(driverId) {
    const [rows] = await pool.query(
      `SELECT 
        apprehensions.*,
        vehicles.plate_number
       FROM apprehensions
       LEFT JOIN vehicles ON vehicles.id = apprehensions.vehicle_id
       WHERE apprehensions.driver_id = ?
       ORDER BY apprehensions.apprehension_date DESC`,
      [driverId]
    );

    return rows;
  }

  static async getNextId(connection = pool) {
    const [rows] = await connection.query(
      `SELECT AUTO_INCREMENT AS next_id
       FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'apprehensions'`
    );

    return rows[0]?.next_id || 1;
  }

  static async updateStatus(id, status, connection = pool) {
    const [result] = await connection.query(
      `UPDATE apprehensions SET status = ? WHERE id = ?`,
      [status, id]
    );

    return result;
  }

  static async updateTotals(id, data, connection = pool) {
    const [result] = await connection.query(
      `UPDATE apprehensions SET
        total_penalty = ?,
        commission_rate = ?
      WHERE id = ?`,
      [data.total_penalty || 0, data.commission_rate || 0, id]
    );

    return result;
  }

  static async update(id, data, connection = pool) {
    const [result] = await connection.query(
      `UPDATE apprehensions SET
        driver_id = ?,
        vehicle_id = ?,
        unregistered_name = ?,
        unregistered_contact = ?,
        unregistered_address = ?,
        apprehension_date = ?,
        location = ?,
        violator_type = ?,
        total_penalty = ?,
        commission_rate = ?,
        remarks = ?
      WHERE id = ?`,
      [
        data.driver_id || null,
        data.vehicle_id || null,
        data.unregistered_name || null,
        data.unregistered_contact || null,
        data.unregistered_address || null,
        data.apprehension_date,
        data.location || null,
        data.violator_type || "REGISTERED_DRIVER",
        data.total_penalty || 0,
        data.commission_rate || 0,
        data.remarks || null,
        id,
      ]
    );

    return result;
  }
}


module.exports = Apprehension;
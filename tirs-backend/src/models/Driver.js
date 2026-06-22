const pool = require("../config/db");

function mapDriverRow(row) {
  return {
    id: row.id,
    driver_code: row.driver_code,
    classification: row.computed_classification || row.classification,

    operator_name: row.operator_name,

    first_name: row.first_name,
    middle_name: row.middle_name,
    last_name: row.last_name,
    suffix: row.suffix,

    birth_date: row.birth_date,
    gender: row.gender,

    contact_number: row.contact_number,
    address: row.address,

    license_number: row.license_number,
    license_expiry: row.license_expiry,

    photo_url: row.photo_url,
    status: row.status,

    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

class Driver {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO drivers (
        driver_code,
        classification,
        operator_name,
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
        photo_url,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.driver_code,
        data.classification || "REGULAR",
        data.operator_name || null,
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
        data.photo_url || null,
        data.status || "ACTIVE",
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT 
        d.*,
        CASE
          WHEN SUM(f.franchise_type = 'SPECIAL') > 0 THEN 'SPECIAL'
          WHEN COUNT(f.id) > 0 THEN 'REGULAR'
          ELSE 'COLORUM'
        END AS computed_classification
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      LEFT JOIN franchises f ON f.id = v.franchise_id
      WHERE d.status != 'INACTIVE'
      GROUP BY d.id
      ORDER BY d.created_at DESC`
    );

    const drivers = [];

    for (const row of rows) {
      const fullDriver = await Driver.findById(row.id);
      if (fullDriver) drivers.push(fullDriver);
    }

    return drivers;
  }

  static async findById(id) {
    const [driverRows] = await pool.query(
      `SELECT 
        d.*,
        CASE
          WHEN SUM(f.franchise_type = 'SPECIAL') > 0 THEN 'SPECIAL'
          WHEN COUNT(f.id) > 0 THEN 'REGULAR'
          ELSE 'COLORUM'
        END AS computed_classification
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      LEFT JOIN franchises f ON f.id = v.franchise_id
      WHERE d.id = ?
      GROUP BY d.id`,
      [id]
    );

    if (!driverRows[0]) return null;

    const driver = mapDriverRow(driverRows[0]);

    const [vehicleRows] = await pool.query(
      `SELECT 
        v.*,
        f.id AS franchise_id,
        f.franchise_number,
        f.franchise_type,
        f.toda_name,
        f.route_area,
        f.registration_date,
        f.expiry_date,
        f.status AS franchise_status
      FROM vehicles v
      LEFT JOIN franchises f ON f.id = v.franchise_id
      WHERE v.driver_id = ?
      ORDER BY v.created_at ASC`,
      [id]
    );

    driver.vehicles = vehicleRows.map((v) => ({
      id: v.id,
      vehicle_code: v.vehicle_code,
      driver_id: v.driver_id,
      franchise_id: v.franchise_id,

      plateNo: v.plate_number,
      motor: v.motor_number,
      engine: v.motor_number,
      chassis: v.chassis_number,
      modelMake: v.model_make,
      color: v.color,
      status: v.status,

      violations: [],
    }));

    driver.franchises = vehicleRows
      .filter((v) => v.franchise_id)
      .map((v) => ({
        id: v.franchise_id,
        vehicle_id: v.id,
        number: v.franchise_number,
        franchise_type: v.franchise_type,
        toda_name: v.toda_name,
        route_area: v.route_area,
        registration_date: v.registration_date,
        expiry_date: v.expiry_date,
        status: v.franchise_status,
      }));

    return driver;
  }

  static async update(id, data) {
    const [result] = await pool.query(
      `UPDATE drivers SET
        classification = ?,
        operator_name = ?,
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
        photo_url = ?,
        status = ?
      WHERE id = ?`,
      [
        data.classification,
        data.operator_name || null,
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
        data.photo_url || null,
        data.status || "ACTIVE",
        id,
      ]
    );

    return result;
  }

  static async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE drivers SET status = 'INACTIVE' WHERE id = ?`,
      [id]
    );

    return result;
  }
}

module.exports = Driver;
const pool = require("../config/db");

class Franchise {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO franchises (
        franchise_number,
        operator_name,
        toda_name,
        route_area,
        registration_date,
        expiry_date
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.franchise_number,
        data.operator_name,
        data.toda_name,
        data.route_area,
        data.registration_date,
        data.expiry_date,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(`SELECT * FROM franchises`);
    return rows;
  }
}

module.exports = Franchise;
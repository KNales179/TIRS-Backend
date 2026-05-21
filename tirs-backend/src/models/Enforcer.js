const pool = require("../config/db");

class Enforcer {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO enforcers (
        user_id,
        enforcer_code,
        first_name,
        middle_name,
        last_name,
        suffix,
        contact_number,
        address,
        position,
        assigned_area,
        profile_photo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.user_id,
        data.enforcer_code,
        data.first_name,
        data.middle_name,
        data.last_name,
        data.suffix,
        data.contact_number,
        data.address,
        data.position,
        data.assigned_area,
        data.profile_photo,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(`SELECT * FROM enforcers`);
    return rows;
  }
}

module.exports = Enforcer;
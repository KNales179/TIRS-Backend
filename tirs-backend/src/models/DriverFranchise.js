const pool = require("../config/db");

class DriverFranchise {
  static async assign(data) {
    const [result] = await pool.query(
      `INSERT INTO driver_franchises (
        driver_id,
        franchise_id,
        is_primary,
        assigned_date
      ) VALUES (?, ?, ?, ?)`,
      [
        data.driver_id,
        data.franchise_id,
        data.is_primary,
        data.assigned_date,
      ]
    );

    return result;
  }
}

module.exports = DriverFranchise;
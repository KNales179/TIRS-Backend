const pool = require("../config/db");

class ViolationStatusHistory {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO violation_status_history (
        violation_id,
        old_status,
        new_status,
        changed_by_user_id,
        remarks
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        data.violation_id,
        data.old_status,
        data.new_status,
        data.changed_by_user_id,
        data.remarks,
      ]
    );

    return result;
  }
}

module.exports = ViolationStatusHistory;
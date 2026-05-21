const pool = require("../config/db");

class Transaction {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO transactions (
        transaction_number,
        driver_id,
        franchise_id,
        violation_id,
        transaction_type,
        amount,
        payment_method,
        reference_number,
        transaction_date,
        remarks,
        created_by_user_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.transaction_number,
        data.driver_id,
        data.franchise_id,
        data.violation_id,
        data.transaction_type,
        data.amount,
        data.payment_method,
        data.reference_number,
        data.transaction_date,
        data.remarks,
        data.created_by_user_id,
      ]
    );

    return result;
  }
}

module.exports = Transaction;
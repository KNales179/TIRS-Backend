const pool = require("../config/db");

class Transaction {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO transactions (
        transaction_code,
        apprehension_id,
        amount_paid,
        payment_method,
        or_number,
        action_taken,
        remarks,
        paid_at,
        created_by_admin_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.transaction_code,
        data.apprehension_id,
        data.amount_paid || 0,
        data.payment_method || "CASH",
        data.or_number || null,
        data.action_taken || null,
        data.remarks || null,
        data.paid_at || new Date(),
        data.created_by_admin_id || null,
      ]
    );

    return result;
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT 
        transactions.*,
        apprehensions.ticket_number,
        admins.full_name AS created_by
       FROM transactions
       LEFT JOIN apprehensions 
        ON apprehensions.id = transactions.apprehension_id
       LEFT JOIN admins 
        ON admins.id = transactions.created_by_admin_id
       ORDER BY transactions.created_at DESC`
    );

    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT 
        transactions.*,
        apprehensions.ticket_number,
        admins.full_name AS created_by
       FROM transactions
       LEFT JOIN apprehensions 
        ON apprehensions.id = transactions.apprehension_id
       LEFT JOIN admins 
        ON admins.id = transactions.created_by_admin_id
       WHERE transactions.id = ?`,
      [id]
    );

    return rows[0];
  }

  static async findByApprehensionId(apprehensionId) {
    const [rows] = await pool.query(
      `SELECT 
        transactions.*,
        admins.full_name AS created_by
       FROM transactions
       LEFT JOIN admins 
        ON admins.id = transactions.created_by_admin_id
       WHERE transactions.apprehension_id = ?
       ORDER BY transactions.created_at DESC`,
      [apprehensionId]
    );

    return rows;
  }

  static async hasPaymentByApprehensionId(apprehensionId, connection = pool) {
    const [rows] = await connection.query(
      `SELECT id 
       FROM transactions 
       WHERE apprehension_id = ? 
       AND action_taken = 'PAYMENT_RECORDED'
       LIMIT 1`,
      [apprehensionId]
    );

    return rows.length > 0;
  }
}

module.exports = Transaction;
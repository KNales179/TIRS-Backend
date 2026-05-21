const pool = require("../config/db");

class User {
  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO users (full_name, username, password_hash, role)
       VALUES (?, ?, ?, ?)`,
      [
        data.full_name,
        data.username,
        data.password_hash,
        data.role,
      ]
    );

    return result;
  }

  static async findByUsername(username) {
    const [rows] = await pool.query(
      `SELECT * FROM users WHERE username = ?`,
      [username]
    );

    return rows[0];
  }

  static async findAll() {
    const [rows] = await pool.query(`SELECT * FROM users`);
    return rows;
  }
}

module.exports = User;
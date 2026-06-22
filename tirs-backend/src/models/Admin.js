// models/Admin.js

const pool = require("../config/db");

class Admin {
  static async countAdmins() {
    const [rows] = await pool.query(`SELECT COUNT(*) AS total FROM admins`);
    return rows[0].total;
  }

  static async countSuperAdmins() {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS total FROM admins WHERE role = 'SUPER_ADMIN'`
    );
    return rows[0].total;
  }

  static async create(data) {
    const [result] = await pool.query(
      `INSERT INTO admins (
        admin_code,
        full_name,
        username,
        email,
        password,
        role,
        status,
        must_change_password,
        created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.admin_code,
        data.full_name,
        data.username,
        data.email || null,
        data.password,
        data.role || "ADMIN",
        data.status || "ACTIVE",
        data.must_change_password ?? true,
        data.created_by || null,
      ]
    );

    return result;
  }

  static async findByUsername(username) {
    const [rows] = await pool.query(
      `SELECT * FROM admins WHERE username = ?`,
      [username]
    );

    return rows[0];
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT 
        id,
        admin_code,
        full_name,
        username,
        email,
        role,
        status,
        must_change_password,
        created_at,
        updated_at
      FROM admins
      WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async findByIdWithPassword(id) {
    const [rows] = await pool.query(
      `SELECT *
      FROM admins
      WHERE id = ?`,
      [id]
    );

    return rows[0];
  }

  static async findAll() {
    const [rows] = await pool.query(
      `SELECT 
        id,
        admin_code,
        full_name,
        username,
        email,
        role,
        status,
        must_change_password,
        created_at,
        updated_at
       FROM admins
       ORDER BY created_at DESC`
    );

    return rows;
  }

  static async updatePassword(id, hashedPassword) {
    const [result] = await pool.query(
      `UPDATE admins
       SET password = ?, must_change_password = false
       WHERE id = ?`,
      [hashedPassword, id]
    );

    return result;
  }

  static async completeFirstLogin(id, data) {
    const [result] = await pool.query(
      `UPDATE admins
      SET 
        username = ?,
        full_name = ?,
        email = ?,
        password = ?,
        must_change_password = false,
        status = 'ACTIVE'
      WHERE id = ?`,
      [
        data.username,
        data.full_name,
        data.email,
        data.password,
        id,
      ]
    );

    return result;
  }

  static async updateProfile(id, data) {
    const [result] = await pool.query(
      `UPDATE admins
      SET
        username = ?,
        full_name = ?,
        email = ?
      WHERE id = ?`,
      [
        data.username,
        data.full_name,
        data.email || null,
        id,
      ]
    );

    return result;
  }

  static async updateOwnPassword(id, hashedPassword) {
    const [result] = await pool.query(
      `UPDATE admins
      SET password = ?
      WHERE id = ?`,
      [hashedPassword, id]
    );

    return result;
  }
}

module.exports = Admin;
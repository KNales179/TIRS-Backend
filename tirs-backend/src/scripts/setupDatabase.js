// scripts/setupDatabase.js

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");
require("dotenv").config();

function generateCode(prefix) {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const r = Math.floor(1000 + Math.random() * 9000);

  return `${prefix}-${y}${m}${d}-${r}`;
}

async function setupDatabase() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "127.0.0.1",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      multipleStatements: true,
    });

    const schemaPath = path.join(__dirname, "../database/schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");

    await connection.query(schemaSql);

    await connection.query(`USE ${process.env.DB_NAME || "tirs_db"}`);

    const [existingSuperAdmins] = await connection.query(
      `SELECT id FROM admins WHERE role = 'SUPER_ADMIN' LIMIT 1`
    );

    if (existingSuperAdmins.length > 0) {
      console.log("✅ Database already set up.");
      console.log("✅ Super admin already exists.");
      return;
    }

    const username = process.env.DEFAULT_SUPER_ADMIN_USERNAME || "superadmin";
    const tempPassword =
      process.env.DEFAULT_SUPER_ADMIN_PASSWORD || "TIRS-SUPER-ADMIN-123";

    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    await connection.query(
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
        generateCode("ADM"),
        "Temporary Super Admin",
        username,
        null,
        hashedPassword,
        "SUPER_ADMIN",
        "ACTIVE",
        true,
        null,
      ]
    );

    console.log("✅ Database setup completed.");
    console.log("✅ Super admin created.");
    console.log("");
    console.log("Login credentials:");
    console.log(`Username: ${username}`);
    console.log(`Temporary Password: ${tempPassword}`);
    console.log("");
    console.log("⚠️ Change this password after first login.");
  } catch (error) {
    console.error("❌ Database setup failed:");
    console.error(error.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
}

setupDatabase();
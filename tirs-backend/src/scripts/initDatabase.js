const bcrypt = require("bcrypt");

const connectDB = require("../config/db");
const Admin = require("../models/Admin");
const generateCode = require("../utils/generateCode");

async function initDatabase() {
  await connectDB();

  const totalSuperAdmins = await Admin.countSuperAdmins();

  if (totalSuperAdmins > 0) {
    console.log("Database init skipped: superadmin already exists.");
    return;
  }

  const username =
    process.env.DEFAULT_SUPER_ADMIN_USERNAME || "superadmin";

  const tempPassword =
    process.env.DEFAULT_SUPER_ADMIN_PASSWORD || "TIRS-SUPER-ADMIN-123";

  const hashedPassword = await bcrypt.hash(tempPassword, 10);

  await Admin.create({
    admin_code: generateCode("ADM"),
    full_name: "Temporary Super Admin",
    username,
    email: null,
    password: hashedPassword,
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    must_change_password: true,
    created_by: null,
  });

  console.log("Database initialized.");
  console.log("Superadmin created.");
  console.log("");
  console.log("Login credentials:");
  console.log(`Username: ${username}`);
  console.log(`Temporary Password: ${tempPassword}`);
  console.log("");
  console.log("Change this password after first login.");
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Database init failed:", error);
      process.exit(1);
    });
}

module.exports = initDatabase;
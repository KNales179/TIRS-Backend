const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const authRoutes = require("./routes/authRoutes");
const driverRoutes = require("./routes/driverRoutes");
const errorHandler = require("./middleware/errorHandler");
const pool = require("./config/db");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "TIRS backend is running",
  });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS test");
    res.json({
      success: true,
      message: "Database connected successfully",
      rows,
    });
  } catch (error) {
    console.error("DB TEST ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message || String(error),
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/drivers", driverRoutes);

app.use(errorHandler);
module.exports = app;
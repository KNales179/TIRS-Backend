const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");

const authRoutes = require("./routes/authRoutes");
const driverRoutes = require("./routes/driverRoutes");
const adminRoutes = require("./routes/adminRoutes");
const enforcerRoutes = require("./routes/enforcerRoutes");
const violationTypeRoutes = require("./routes/violationTypeRoutes");
const apprehensionRoutes = require("./routes/apprehensionRoutes");
const systemSettingRoutes = require("./routes/systemSettingRoutes");
const todaRoutes = require("./routes/todaRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],

        scriptSrc: ["'self'"],

        styleSrc: [
          "'self'",
          "'unsafe-inline'",
        ],

        imgSrc: [
          "'self'",
          "data:",
          "https://res.cloudinary.com",
        ],

        connectSrc: [
          "'self'",
          "https://res.cloudinary.com",
        ],

        fontSrc: [
          "'self'",
          "data:",
        ],

        objectSrc: ["'none'"],

        upgradeInsecureRequests: [],
      },
    },

    crossOriginOpenerPolicy: false,
    originAgentCluster: false,
  })
);


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "TIRS backend is running",
  });
});

app.get("/api/test-db", async (req, res) => {
  try {
    res.json({
      success: true,
      message: "Database connected successfully",
      database: mongoose.connection.name,
      readyState: mongoose.connection.readyState,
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
app.use("/api/admins", adminRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/enforcers", enforcerRoutes);
app.use("/api/violation-types", violationTypeRoutes);
app.use("/api/apprehensions", apprehensionRoutes);
app.use("/api/settings", systemSettingRoutes);
app.use("/api/todas", todaRoutes);
app.use("/api/uploads", uploadRoutes);

const publicPath = path.join(__dirname, "../public");

app.use(
  express.static(publicPath, {
    index: false,
    etag: true,
    maxAge: "1y",
    setHeaders(res, filePath) {
      if (filePath.endsWith("index.html")) {
        res.setHeader("Cache-Control", "no-store");
      }

      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    },
  })
);

app.get(/^\/(?!api).*/, (req, res, next) => {
  if (!req.accepts("html")) {
    return next();
  }

  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(publicPath, "index.html"));
});

app.use(errorHandler);

module.exports = app;
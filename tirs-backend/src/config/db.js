const mongoose = require("mongoose");
require("dotenv").config();

let isConnected = false;

async function connectDB() {
  try {
    if (isConnected) return;

    const mongoUri =
      process.env.MONGO_URI || "mongodb://127.0.0.1:27017/tirs_db_mongo";

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });

    isConnected = true;

    console.log(`MongoDB connected: ${mongoose.connection.name}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
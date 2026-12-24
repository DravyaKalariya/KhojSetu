// ============================================================================
// config/db.js - MongoDB Connection using Mongoose & dotenv
// ============================================================================

const mongoose = require("mongoose");
require("dotenv").config();

// Connect to MongoDB using MONGODB_URI from backend/.env
async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.error("MONGODB_URI is missing in backend/.env");
    return false;
  }

  try {
    await mongoose.connect(mongoUri, { dbName: "khojsetu" });
    console.log("Connected to MongoDB database:", mongoose.connection.name);
    return true;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
}

module.exports = {
  connectDB,
  mongoose
};

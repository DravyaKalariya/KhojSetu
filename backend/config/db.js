// ============================================================================
// config/db.js - MySQL Connection Pool using mysql2/promise
// ============================================================================

const mysql = require("mysql2/promise");
require("dotenv").config();

// Create a reusable connection pool so multiple requests share connections
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "khojsetu",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test database connection once on server startup
async function testDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    console.log("Connected to MySQL database:", process.env.DB_NAME || "khojsetu");
    connection.release();
  } catch (error) {
    console.error("MySQL connection failed:", error.message);
  }
}

module.exports = {
  pool,
  testDatabaseConnection
};

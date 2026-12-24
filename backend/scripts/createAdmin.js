// ============================================================================
// scripts/createAdmin.js - Development-Only Initial Admin Account Creator
// Usage: npm run seed-admin (reads credentials from backend/.env)
// Never allow regular students to assign themselves the 'admin' role via API.
// ============================================================================

const bcrypt = require("bcrypt");
require("dotenv").config();
const { pool } = require("../config/db");

async function createInitialAdmin() {
  const name = process.env.ADMIN_NAME || "Campus Admin";
  const studentId = (process.env.ADMIN_STUDENT_ID || "ADMIN001").toUpperCase();
  const email = (process.env.ADMIN_EMAIL || "admin@college.edu").toLowerCase();
  const phone = process.env.ADMIN_PHONE || "9000000000";
  const plainPassword = process.env.ADMIN_PASSWORD || "Admin@1234";

  try {
    const [existing] = await pool.query(
      "SELECT id FROM students WHERE student_id = ? OR email = ?",
      [studentId, email]
    );

    const passwordHash = await bcrypt.hash(plainPassword, 10);

    if (existing.length > 0) {
      await pool.query(
        "UPDATE students SET name = ?, phone = ?, password_hash = ?, role = 'admin' WHERE id = ?",
        [name, phone, passwordHash, existing[0].id]
      );
      console.log("Updated existing admin account:", studentId);
    } else {
      await pool.query(
        "INSERT INTO students (name, student_id, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, 'admin')",
        [name, studentId, email, phone, passwordHash]
      );
      console.log("Created initial admin account:", studentId);
    }
  } catch (error) {
    console.error("Failed to create admin account:", error.message);
  } finally {
    await pool.end();
  }
}

createInitialAdmin();

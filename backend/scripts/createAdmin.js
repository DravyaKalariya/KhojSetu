// ============================================================================
// scripts/createAdmin.js - Development-Only Initial Admin Account Creator (MongoDB)
// Usage: npm run seed-admin (reads credentials from backend/.env)
// ============================================================================

const bcrypt = require("bcrypt");
require("dotenv").config();
const { connectDB, mongoose } = require("../config/db");
const Student = require("../models/Student");

async function createInitialAdmin() {
  const name = process.env.ADMIN_NAME || "Campus Admin";
  const studentId = (process.env.ADMIN_STUDENT_ID || "ADMIN001").toUpperCase();
  const email = (process.env.ADMIN_EMAIL || "admin@college.edu").toLowerCase();
  const phone = process.env.ADMIN_PHONE || "9000000000";
  const plainPassword = process.env.ADMIN_PASSWORD || "Admin@1234";

  try {
    const connected = await connectDB();
    if (!connected) return;

    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const existing = await Student.findOne({
      $or: [{ student_id: studentId }, { email: email }]
    });

    if (existing) {
      existing.name = name;
      existing.phone = phone;
      existing.password_hash = passwordHash;
      existing.role = "admin";
      await existing.save();
      console.log("Updated existing admin account:", studentId);
    } else {
      await Student.create({
        name: name,
        student_id: studentId,
        email: email,
        phone: phone,
        password_hash: passwordHash,
        role: "admin"
      });
      console.log("Created initial admin account:", studentId);
    }
  } catch (error) {
    console.error("Failed to create admin account:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

createInitialAdmin();

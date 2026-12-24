// ============================================================================
// scripts/seedSampleData.js - Optional Sample Students & Items (MongoDB)
// Usage: npm run seed-sample
// ============================================================================

const bcrypt = require("bcrypt");
require("dotenv").config();
const { connectDB, mongoose } = require("../config/db");
const Student = require("../models/Student");
const Item = require("../models/Item");

async function seedSampleData() {
  try {
    const connected = await connectDB();
    if (!connected) return;

    const passwordHash = await bcrypt.hash("campus123", 10);

    let student1 = await Student.findOne({ student_id: "CSE2026001" });
    if (!student1) {
      student1 = await Student.create({
        name: "Aarav Sharma",
        student_id: "CSE2026001",
        email: "aarav@college.edu",
        phone: "9876543210",
        password_hash: passwordHash,
        role: "student"
      });
    }

    let student2 = await Student.findOne({ student_id: "ECE2026014" });
    if (!student2) {
      student2 = await Student.create({
        name: "Priya Verma",
        student_id: "ECE2026014",
        email: "priya@college.edu",
        phone: "9812345678",
        password_hash: passwordHash,
        role: "student"
      });
    }

    const existingItemsCount = await Item.countDocuments();
    if (existingItemsCount === 0) {
      await Item.insertMany([
        {
          item_name: "Casio fx-991EX Scientific Calculator",
          type: "lost",
          category: "Electronics",
          location: "Engineering Block A",
          item_date: "2026-12-18",
          description: "Black scientific calculator with a small name sticker on the back cover.",
          status: "Lost",
          reported_by: student1._id
        },
        {
          item_name: "College Student ID Card",
          type: "found",
          category: "ID Cards",
          location: "Central Library",
          item_date: "2026-12-19",
          description: "Found near the second-floor reading tables.",
          collection_location: "Central Library Help Desk",
          status: "Found",
          reported_by: student2._id
        },
        {
          item_name: "Data Structures Textbook",
          type: "lost",
          category: "Books",
          location: "Cafeteria",
          item_date: "2026-12-20",
          description: "Green paperback textbook with sticky notes in Chapter 3.",
          status: "Lost",
          reported_by: student1._id
        },
        {
          item_name: "Navy Blue Wildcraft Backpack",
          type: "found",
          category: "Bags",
          location: "Main Auditorium",
          item_date: "2026-12-20",
          description: "Left behind near row G after the orientation seminar.",
          collection_location: "Student Affairs Office (Block C)",
          status: "Found",
          reported_by: student2._id
        },
        {
          item_name: "Grey Zip-Up College Hoodie",
          type: "lost",
          category: "Clothing",
          location: "Sports Complex",
          item_date: "2026-12-22",
          description: "Medium size grey hoodie left on the bleachers.",
          status: "Returned",
          reported_by: student1._id
        }
      ]);
      console.log("Inserted sample students and 5 sample items.");
    } else {
      console.log("Sample items already exist; skipped item seeding.");
    }
  } catch (error) {
    console.error("Sample seed error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedSampleData();

// ============================================================================
// controllers/adminController.js - Protected Administrator Actions (MongoDB)
// ============================================================================

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Student = require("../models/Student");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

// GET /api/admin/students
async function getAllStudents(req, res) {
  try {
    const docs = await Student.find().select("-password_hash").sort({ createdAt: -1 });
    const students = docs.map(function (s) {
      return {
        id: s._id.toString(),
        name: s.name,
        student_id: s.student_id,
        email: s.email,
        phone: s.phone,
        role: s.role,
        created_at: s.createdAt ? s.createdAt.toISOString().slice(0, 10) : ""
      };
    });
    res.json({ students: students });
  } catch (error) {
    console.error("Admin get students error:", error.message);
    res.status(500).json({ error: "Failed to load students." });
  }
}

// GET /api/admin/items
async function getAllItemsAdmin(req, res) {
  try {
    const docs = await Item.find()
      .populate("reported_by", "name student_id")
      .sort({ createdAt: -1 });

    const items = docs.map(function (doc) {
      const reporter = doc.reported_by;
      return {
        id: doc._id.toString(),
        item_name: doc.item_name,
        type: doc.type,
        category: doc.category,
        location: doc.location,
        item_date: doc.item_date,
        status: doc.status,
        collection_location: doc.collection_location,
        reporter_name: reporter ? reporter.name : "",
        reporter_student_id: reporter ? reporter.student_id : ""
      };
    });

    res.json({ items: items });
  } catch (error) {
    console.error("Admin get items error:", error.message);
    res.status(500).json({ error: "Failed to load items." });
  }
}

// GET /api/admin/claims
async function getAllClaimsAdmin(req, res) {
  try {
    const docs = await Claim.find()
      .populate("item_id", "item_name")
      .populate("student_id", "name student_id phone")
      .sort({ createdAt: -1 });

    const claims = docs.map(function (c) {
      return {
        id: c._id.toString(),
        item_id: c.item_id ? c.item_id._id.toString() : "",
        item_name: c.item_id ? c.item_id.item_name : "Removed Item",
        claimant_name: c.student_id ? c.student_id.name : "",
        claimant_student_id: c.student_id ? c.student_id.student_id : "",
        claimant_phone: c.student_id ? c.student_id.phone : "",
        ownership_details: c.ownership_details,
        status: c.status,
        admin_response: c.admin_response,
        submitted_date: c.createdAt ? c.createdAt.toISOString().slice(0, 10) : ""
      };
    });

    res.json({ claims: claims });
  } catch (error) {
    console.error("Admin get claims error:", error.message);
    res.status(500).json({ error: "Failed to load claims." });
  }
}

// PATCH /api/admin/claims/:id
async function reviewClaim(req, res) {
  try {
    const claimId = req.params.id;
    const status = req.body.status;
    const adminResponse = (req.body.admin_response || "").trim();

    if (!mongoose.Types.ObjectId.isValid(claimId)) {
      return res.status(400).json({ error: "Invalid claim ID." });
    }

    if (status !== "Approved" && status !== "Rejected" && status !== "Pending") {
      return res.status(400).json({ error: "Invalid claim status." });
    }

    const claim = await Claim.findById(claimId);
    if (!claim) {
      return res.status(404).json({ error: "Claim not found." });
    }

    claim.status = status;
    claim.admin_response = adminResponse || null;
    await claim.save();

    if (status === "Approved") {
      await Item.findByIdAndUpdate(claim.item_id, { status: "Claimed" });
    }

    res.json({ message: "Claim #" + claimId + " updated to " + status + "." });
  } catch (error) {
    console.error("Admin review claim error:", error.message);
    res.status(500).json({ error: "Failed to update claim." });
  }
}

// DELETE /api/admin/items/:id
async function deleteItemAdmin(req, res) {
  try {
    const itemId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const item = await Item.findByIdAndDelete(itemId);
    if (!item) {
      return res.status(404).json({ error: "Item not found." });
    }

    await Claim.deleteMany({ item_id: itemId });

    if (item.image_path) {
      const fullPath = path.join(__dirname, "..", "uploads", path.basename(item.image_path));
      fs.unlink(fullPath, function () {});
    }

    res.json({ message: "Item #" + itemId + " removed by administrator." });
  } catch (error) {
    console.error("Admin delete item error:", error.message);
    res.status(500).json({ error: "Failed to delete item." });
  }
}

module.exports = {
  getAllStudents,
  getAllItemsAdmin,
  getAllClaimsAdmin,
  reviewClaim,
  deleteItemAdmin
};

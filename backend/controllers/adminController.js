// ============================================================================
// controllers/adminController.js - Protected Administrator Actions
// ============================================================================

const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

// GET /api/admin/students - List all registered users (never include password_hash)
async function getAllStudents(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, student_id, email, phone, role, DATE_FORMAT(created_at, '%Y-%m-%d') AS created_at " +
        "FROM students ORDER BY created_at DESC"
    );
    res.json({ students: rows });
  } catch (error) {
    console.error("Admin get students error:", error.message);
    res.status(500).json({ error: "Failed to load students." });
  }
}

// GET /api/admin/items - List all reported items with reporter info
async function getAllItemsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT i.id, i.item_name, i.type, i.category, i.location, DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date, " +
        "i.status, i.collection_location, s.name AS reporter_name, s.student_id AS reporter_student_id " +
        "FROM items i JOIN students s ON i.reported_by = s.id ORDER BY i.created_at DESC"
    );
    res.json({ items: rows });
  } catch (error) {
    console.error("Admin get items error:", error.message);
    res.status(500).json({ error: "Failed to load items." });
  }
}

// GET /api/admin/claims - List all ownership claims with private evidence for review
async function getAllClaimsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT c.id, c.item_id, c.ownership_details, c.status, c.admin_response, " +
        "DATE_FORMAT(c.created_at, '%Y-%m-%d') AS submitted_date, " +
        "i.item_name, s.name AS claimant_name, s.student_id AS claimant_student_id, s.phone AS claimant_phone " +
        "FROM claims c " +
        "JOIN items i ON c.item_id = i.id " +
        "JOIN students s ON c.student_id = s.id " +
        "ORDER BY c.created_at DESC"
    );
    res.json({ claims: rows });
  } catch (error) {
    console.error("Admin get claims error:", error.message);
    res.status(500).json({ error: "Failed to load claims." });
  }
}

// PATCH /api/admin/claims/:id - Approve or Reject a claim
async function reviewClaim(req, res) {
  try {
    const claimId = Number(req.params.id);
    const status = req.body.status;
    const adminResponse = (req.body.admin_response || "").trim();

    if (!Number.isInteger(claimId) || claimId <= 0) {
      return res.status(400).json({ error: "Invalid claim ID." });
    }

    if (status !== "Approved" && status !== "Rejected" && status !== "Pending") {
      return res.status(400).json({ error: "Invalid claim status." });
    }

    const [claims] = await pool.query("SELECT id, item_id FROM claims WHERE id = ?", [claimId]);
    if (claims.length === 0) {
      return res.status(404).json({ error: "Claim not found." });
    }

    await pool.query(
      "UPDATE claims SET status = ?, admin_response = ? WHERE id = ?",
      [status, adminResponse || null, claimId]
    );

    // If approved, mark the item as Claimed (admin can mark Returned once physically handed over)
    if (status === "Approved") {
      await pool.query("UPDATE items SET status = 'Claimed' WHERE id = ?", [claims[0].item_id]);
    }

    res.json({ message: "Claim #" + claimId + " updated to " + status + "." });
  } catch (error) {
    console.error("Admin review claim error:", error.message);
    res.status(500).json({ error: "Failed to update claim." });
  }
}

// DELETE /api/admin/items/:id - Remove inappropriate or spam reports
async function deleteItemAdmin(req, res) {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const [rows] = await pool.query("SELECT image_path FROM items WHERE id = ?", [itemId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Item not found." });
    }

    await pool.query("DELETE FROM items WHERE id = ?", [itemId]);

    if (rows[0].image_path) {
      const fullPath = path.join(__dirname, "..", "uploads", path.basename(rows[0].image_path));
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

// ============================================================================
// controllers/claimController.js - Ownership Claim Submission & Viewing
// ============================================================================

const { pool } = require("../config/db");

// POST /api/claims - Submit an ownership claim for a found item
async function createClaim(req, res) {
  try {
    const itemId = Number(req.body.item_id);
    const ownershipDesc = (req.body.ownership_description || "").trim();
    const identifyingDetails = (req.body.identifying_details || "").trim();
    const studentId = req.session.user.id;

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    if (!ownershipDesc || !identifyingDetails) {
      return res.status(400).json({ error: "Ownership description and identifying details are required." });
    }

    // Verify the item exists and is a found item
    const [items] = await pool.query("SELECT id, type, status FROM items WHERE id = ?", [itemId]);
    if (items.length === 0) {
      return res.status(404).json({ error: "Item not found." });
    }

    if (items[0].type !== "found") {
      return res.status(400).json({ error: "Only found items can be claimed." });
    }

    if (items[0].status === "Returned") {
      return res.status(400).json({ error: "This item has already been returned." });
    }

    // Prevent duplicate claims by the same student
    const [existingClaims] = await pool.query(
      "SELECT id FROM claims WHERE item_id = ? AND student_id = ?",
      [itemId, studentId]
    );

    if (existingClaims.length > 0) {
      return res.status(409).json({ error: "You have already submitted a claim for this item." });
    }

    const combinedDetails =
      "Ownership: " + ownershipDesc + " | Identifying Marks: " + identifyingDetails;

    const [result] = await pool.query(
      "INSERT INTO claims (item_id, student_id, ownership_details, status) VALUES (?, ?, ?, 'Pending')",
      [itemId, studentId, combinedDetails]
    );

    // Update item status from Found to Claimed
    if (items[0].status === "Found") {
      await pool.query("UPDATE items SET status = 'Claimed' WHERE id = ?", [itemId]);
    }

    res.status(201).json({
      message: "Claim submitted! An administrator will review your details.",
      claimId: result.insertId
    });
  } catch (error) {
    console.error("Create claim error:", error.message);
    res.status(500).json({ error: "Failed to submit claim." });
  }
}

// GET /api/claims/my-claims - View claims submitted by the logged-in student
async function getMyClaims(req, res) {
  try {
    const studentId = req.session.user.id;
    const [rows] = await pool.query(
      "SELECT c.id, c.item_id, c.status, c.admin_response, DATE_FORMAT(c.created_at, '%Y-%m-%d') AS submitted_date, " +
        "i.item_name, i.collection_location " +
        "FROM claims c JOIN items i ON c.item_id = i.id " +
        "WHERE c.student_id = ? ORDER BY c.created_at DESC",
      [studentId]
    );
    res.json({ claims: rows });
  } catch (error) {
    console.error("Get my claims error:", error.message);
    res.status(500).json({ error: "Failed to fetch your claims." });
  }
}

module.exports = {
  createClaim,
  getMyClaims
};

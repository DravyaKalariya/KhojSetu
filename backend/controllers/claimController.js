// ============================================================================
// controllers/claimController.js - Ownership Claim Submission & Viewing (MongoDB)
// ============================================================================

const mongoose = require("mongoose");
const Claim = require("../models/Claim");
const Item = require("../models/Item");

// POST /api/claims
async function createClaim(req, res) {
  try {
    const itemId = req.body.item_id;
    const ownershipDesc = (req.body.ownership_description || "").trim();
    const identifyingDetails = (req.body.identifying_details || "").trim();
    const studentId = req.session.user.id;

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    if (!ownershipDesc || !identifyingDetails) {
      return res.status(400).json({ error: "Ownership description and identifying details are required." });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ error: "Item not found." });
    }

    if (item.type !== "found") {
      return res.status(400).json({ error: "Only found items can be claimed." });
    }

    if (item.status === "Returned") {
      return res.status(400).json({ error: "This item has already been returned." });
    }

    // Prevent duplicate claims by the same student
    const existingClaim = await Claim.findOne({ item_id: itemId, student_id: studentId });
    if (existingClaim) {
      return res.status(409).json({ error: "You have already submitted a claim for this item." });
    }

    const combinedDetails =
      "Ownership: " + ownershipDesc + " | Identifying Marks: " + identifyingDetails;

    const created = await Claim.create({
      item_id: itemId,
      student_id: studentId,
      ownership_details: combinedDetails,
      status: "Pending"
    });

    if (item.status === "Found") {
      item.status = "Claimed";
      await item.save();
    }

    res.status(201).json({
      message: "Claim submitted! An administrator will review your details.",
      claimId: created._id.toString()
    });
  } catch (error) {
    console.error("Create claim error:", error.message);
    res.status(500).json({ error: "Failed to submit claim." });
  }
}

// GET /api/claims/my-claims
async function getMyClaims(req, res) {
  try {
    const studentId = req.session.user.id;
    const docs = await Claim.find({ student_id: studentId })
      .populate("item_id", "item_name collection_location")
      .sort({ createdAt: -1 });

    const claims = docs.map(function (doc) {
      const item = doc.item_id;
      return {
        id: doc._id.toString(),
        item_id: item ? item._id.toString() : "",
        item_name: item ? item.item_name : "Removed Item",
        collection_location: item ? item.collection_location : null,
        status: doc.status,
        admin_response: doc.admin_response,
        submitted_date: doc.createdAt ? doc.createdAt.toISOString().slice(0, 10) : ""
      };
    });

    res.json({ claims: claims });
  } catch (error) {
    console.error("Get my claims error:", error.message);
    res.status(500).json({ error: "Failed to fetch your claims." });
  }
}

module.exports = {
  createClaim,
  getMyClaims
};

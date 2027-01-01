// ============================================================================
// controllers/claimController.js - Direct Student-to-Student Contact & Handover
// ============================================================================

const mongoose = require("mongoose");
const Claim = require("../models/Claim");
const Item = require("../models/Item");

// POST /api/claims - Submit a direct contact request to the finder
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
      return res.status(400).json({ error: "Only found items can be requested." });
    }

    if (item.reported_by.toString() === studentId) {
      return res.status(400).json({ error: "You cannot send a contact request for your own found item." });
    }

    if (item.status === "Returned") {
      return res.status(400).json({ error: "This item has already been returned." });
    }

    // Prevent duplicate requests by the same student
    const existingClaim = await Claim.findOne({ item_id: itemId, student_id: studentId });
    if (existingClaim) {
      return res.status(409).json({ error: "You have already contacted the finder for this item." });
    }

    const combinedDetails =
      "Ownership: " + ownershipDesc + " | Identifying Marks: " + identifyingDetails;

    const created = await Claim.create({
      item_id: itemId,
      student_id: studentId,
      ownership_details: combinedDetails,
      status: "Pending"
    });

    if (item.status === "Found" || item.status === "Available") {
      item.status = "Contacted";
      await item.save();
    }

    res.status(201).json({
      message: "Contact request sent to the finder! Track their response in My Item Requests.",
      claimId: created._id.toString()
    });
  } catch (error) {
    console.error("Create claim error:", error.message);
    res.status(500).json({ error: "Failed to send contact request." });
  }
}

// GET /api/claims/my-claims - View outgoing item requests ("My Item Requests")
async function getMyClaims(req, res) {
  try {
    const studentId = req.session.user.id;
    const docs = await Claim.find({ student_id: studentId })
      .populate({
        path: "item_id",
        select: "item_name collection_location status show_phone reported_by",
        populate: {
          path: "reported_by",
          select: "name student_id phone"
        }
      })
      .sort({ createdAt: -1 });

    const claims = docs.map(function (doc) {
      const item = doc.item_id;
      const finder = item && item.reported_by ? item.reported_by : null;
      const canSeePhone =
        finder &&
        (item.show_phone ||
          doc.status === "Accepted" ||
          doc.status === "Ready for Collection");

      return {
        id: doc._id.toString(),
        item_id: item ? item._id.toString() : "",
        item_name: item ? item.item_name : "Removed Item",
        item_status: item ? item.status : "Unavailable",
        collection_location: item ? item.collection_location : null,
        finder_name: finder ? finder.name : "Student",
        finder_phone: canSeePhone ? finder.phone : null,
        status: doc.status,
        finder_response: doc.finder_response || doc.admin_response || null,
        submitted_date: doc.createdAt ? doc.createdAt.toISOString().slice(0, 10) : ""
      };
    });

    res.json({ claims: claims });
  } catch (error) {
    console.error("Get my claims error:", error.message);
    res.status(500).json({ error: "Failed to fetch your item requests." });
  }
}

// GET /api/claims/incoming - View requests for the logged-in finder's found items
async function getIncomingRequests(req, res) {
  try {
    const finderId = req.session.user.id;
    const myFoundItems = await Item.find({ reported_by: finderId, type: "found" }).select("_id");
    const itemIds = myFoundItems.map(function (i) { return i._id; });

    if (itemIds.length === 0) {
      return res.json({ requests: [] });
    }

    const docs = await Claim.find({ item_id: { $in: itemIds } })
      .populate("item_id", "item_name status collection_location")
      .populate("student_id", "name student_id phone")
      .sort({ createdAt: -1 });

    const requests = docs.map(function (doc) {
      const item = doc.item_id;
      const claimant = doc.student_id;
      const showClaimantPhone =
        doc.status === "Accepted" || doc.status === "Ready for Collection" || doc.status === "Completed";

      return {
        id: doc._id.toString(),
        item_id: item ? item._id.toString() : "",
        item_name: item ? item.item_name : "Removed Item",
        item_status: item ? item.status : "",
        collection_location: item ? item.collection_location : "",
        claimant_name: claimant ? claimant.name : "Student",
        claimant_student_id: claimant ? claimant.student_id : "",
        claimant_phone: showClaimantPhone && claimant ? claimant.phone : null,
        ownership_details: doc.ownership_details,
        status: doc.status,
        finder_response: doc.finder_response || null,
        submitted_date: doc.createdAt ? doc.createdAt.toISOString().slice(0, 10) : ""
      };
    });

    res.json({ requests: requests });
  } catch (error) {
    console.error("Get incoming requests error:", error.message);
    res.status(500).json({ error: "Failed to fetch incoming requests." });
  }
}

// PATCH /api/claims/:id/respond - Finder responds to a request (Accept, Decline, Ready for Collection, Completed)
async function respondToRequest(req, res) {
  try {
    const claimId = req.params.id;
    const newStatus = req.body.status;
    const finderResponse = (req.body.finder_response || "").trim();
    const finderId = req.session.user.id;

    const allowedStatuses = ["Accepted", "Declined", "Ready for Collection", "Completed"];
    if (!mongoose.Types.ObjectId.isValid(claimId) || allowedStatuses.indexOf(newStatus) === -1) {
      return res.status(400).json({ error: "Invalid request ID or status." });
    }

    const claim = await Claim.findById(claimId).populate("item_id");
    if (!claim || !claim.item_id) {
      return res.status(404).json({ error: "Request or item not found." });
    }

    if (claim.item_id.reported_by.toString() !== finderId) {
      return res.status(403).json({ error: "Only the finder can respond to this request." });
    }

    claim.status = newStatus;
    if (finderResponse) {
      claim.finder_response = finderResponse;
    }
    await claim.save();

    // Update item availability status automatically
    if (newStatus === "Ready for Collection") {
      claim.item_id.status = "Ready for Collection";
      await claim.item_id.save();
    } else if (newStatus === "Completed") {
      claim.item_id.status = "Returned";
      await claim.item_id.save();
    }

    res.json({
      message: "Request updated to " + newStatus + "."
    });
  } catch (error) {
    console.error("Respond to request error:", error.message);
    res.status(500).json({ error: "Failed to update request." });
  }
}

// DELETE /api/claims/:id - Claimant cancels their own request
async function cancelClaim(req, res) {
  try {
    const claimId = req.params.id;
    const studentId = req.session.user.id;

    if (!mongoose.Types.ObjectId.isValid(claimId)) {
      return res.status(400).json({ error: "Invalid request ID." });
    }

    const claim = await Claim.findById(claimId);
    if (!claim) {
      return res.status(404).json({ error: "Request not found." });
    }

    if (claim.student_id.toString() !== studentId) {
      return res.status(403).json({ error: "You can only cancel your own requests." });
    }

    await Claim.deleteOne({ _id: claimId });
    res.json({ message: "Item request cancelled." });
  } catch (error) {
    console.error("Cancel claim error:", error.message);
    res.status(500).json({ error: "Failed to cancel request." });
  }
}

module.exports = {
  createClaim,
  getMyClaims,
  getIncomingRequests,
  respondToRequest,
  cancelClaim
};

// ============================================================================
// models/Claim.js - Mongoose Schema for Ownership Claims
// ============================================================================

const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
  {
    item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true
    },
    student_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },
    ownership_details: {
      type: String,
      required: true,
      trim: true
    },
    purchase_details: {
      type: String,
      default: "",
      trim: true
    },
    additional_info: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ["Pending Verification", "Pending", "Accepted", "Rejected", "Declined", "Ready for Collection", "Returned", "Completed", "Cancelled", "Approved"],
      default: "Pending Verification"
    },
    finder_response: {
      type: String,
      default: null,
      trim: true
    },
    admin_response: {
      type: String,
      default: null,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate claims by the same student on the same item
claimSchema.index({ item_id: 1, student_id: 1 }, { unique: true });

module.exports = mongoose.model("Claim", claimSchema);

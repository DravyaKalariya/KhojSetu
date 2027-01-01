// ============================================================================
// models/Notification.js - Persistent Student Notifications in MongoDB
// ============================================================================

const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },
    sender_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },
    item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true
    },
    claim_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Claim",
      default: null
    },
    type: {
      type: String,
      enum: [
        "request_submitted",
        "request_accepted",
        "request_rejected",
        "ready_for_collection",
        "item_returned"
      ],
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    is_read: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Notification", notificationSchema);

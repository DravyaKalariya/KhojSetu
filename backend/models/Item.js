// ============================================================================
// models/Item.js - Mongoose Schema for Lost & Found Items
// ============================================================================

const mongoose = require("mongoose");

const VALID_CATEGORIES = [
  "Electronics",
  "Books",
  "ID Cards",
  "Bags",
  "Accessories",
  "Clothing",
  "Stationery",
  "Keys",
  "Others"
];

const itemSchema = new mongoose.Schema(
  {
    item_name: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ["lost", "found"],
      required: true
    },
    category: {
      type: String,
      enum: VALID_CATEGORIES,
      required: true
    },
    location: {
      type: String,
      required: true,
      trim: true
    },
    item_date: {
      type: String,
      required: true
    },
    image_path: {
      type: String,
      default: null
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    collection_location: {
      type: String,
      default: null,
      trim: true
    },
    status: {
      type: String,
      enum: ["Lost", "Found", "Available", "Contacted", "Ready for Collection", "Claimed", "Returned"],
      default: "Lost"
    },
    show_phone: {
      type: Boolean,
      default: false
    },
    reported_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Item", itemSchema);

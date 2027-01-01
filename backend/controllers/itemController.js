// ============================================================================
// controllers/itemController.js - Lost & Found Item CRUD + Search (MongoDB)
// ============================================================================

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Item = require("../models/Item");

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

const VALID_STATUSES = ["Lost", "Found", "Available", "Contacted", "Ready for Collection", "Claimed", "Returned"];

function deleteUploadedFile(imagePath) {
  if (!imagePath) return;
  const fullPath = path.join(__dirname, "..", "uploads", path.basename(imagePath));
  fs.unlink(fullPath, function () {});
}

// Format MongoDB Item document into clean JSON for frontend
function formatItem(doc) {
  const reporter = doc.reported_by && doc.reported_by.name ? doc.reported_by : null;
  const showPhone = Boolean(doc.show_phone);
  return {
    id: doc._id.toString(),
    item_name: doc.item_name,
    type: doc.type,
    category: doc.category,
    location: doc.location,
    item_date: doc.item_date,
    image_path: doc.image_path,
    description: doc.description,
    collection_location: doc.collection_location,
    status: doc.status,
    show_phone: showPhone,
    reported_by: reporter ? reporter._id.toString() : doc.reported_by.toString(),
    reporter_name: reporter ? reporter.name : "",
    reporter_student_id: reporter ? reporter.student_id : "",
    reporter_phone: showPhone && reporter && reporter.phone ? reporter.phone : null,
    created_at: doc.createdAt
  };
}

// GET /api/items?type=lost|found&search=...&category=...&location=...&sort=newest|oldest
async function getItems(req, res) {
  try {
    const filter = {};
    const type = req.query.type;
    const search = (req.query.search || "").trim();
    const category = (req.query.category || "").trim();
    const location = (req.query.location || "").trim();
    const sortDir = req.query.sort === "oldest" ? 1 : -1;

    if (type === "lost" || type === "found") {
      filter.type = type;
      if (type === "found") {
        // Exclude returned items from available Found Items listing
        filter.status = { $ne: "Returned" };
      }
    }
    if (search) {
      filter.item_name = { $regex: search, $options: "i" };
    }
    if (category && category !== "all") {
      filter.category = category;
    }
    if (location) {
      filter.location = { $regex: location, $options: "i" };
    }

    const docs = await Item.find(filter)
      .populate("reported_by", "name student_id phone")
      .sort({ item_date: sortDir, createdAt: sortDir });

    res.json({ items: docs.map(formatItem) });
  } catch (error) {
    console.error("Get items error:", error.message);
    res.status(500).json({ error: "Failed to fetch items." });
  }
}

// GET /api/items/my-reports
async function getMyReports(req, res) {
  try {
    const userId = req.session.user.id;
    const docs = await Item.find({ reported_by: userId })
      .populate("reported_by", "name student_id")
      .sort({ createdAt: -1 });

    res.json({ items: docs.map(formatItem) });
  } catch (error) {
    console.error("Get my reports error:", error.message);
    res.status(500).json({ error: "Failed to fetch your reports." });
  }
}

// GET /api/items/:id
async function getItemById(req, res) {
  try {
    const itemId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const doc = await Item.findById(itemId).populate("reported_by", "name student_id phone");
    if (!doc) {
      return res.status(404).json({ error: "Item not found." });
    }

    res.json({ item: formatItem(doc) });
  } catch (error) {
    console.error("Get item by ID error:", error.message);
    res.status(500).json({ error: "Failed to fetch item details." });
  }
}

// POST /api/items
async function createItem(req, res) {
  try {
    const itemName = (req.body.item_name || "").trim();
    const type = req.body.type;
    const category = req.body.category;
    const location = (req.body.location || "").trim();
    const itemDate = req.body.item_date;
    const description = (req.body.description || "").trim();
    const collectionLocation = (req.body.collection_location || "").trim();

    if (!itemName || (type !== "lost" && type !== "found") || !location || !itemDate || !description) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Please fill in all required item fields." });
    }

    if (VALID_CATEGORIES.indexOf(category) === -1) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Invalid item category." });
    }

    if (type === "found" && !collectionLocation) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Collection location is required for found items." });
    }

    const imagePath = req.file ? "/uploads/" + req.file.filename : null;
    const defaultStatus = type === "found" ? "Available" : "Lost";
    const showPhone = req.body.show_phone === "true" || req.body.show_phone === true;

    const created = await Item.create({
      item_name: itemName,
      type: type,
      category: category,
      location: location,
      item_date: itemDate,
      image_path: imagePath,
      description: description,
      collection_location: type === "found" ? collectionLocation : null,
      status: defaultStatus,
      show_phone: showPhone,
      reported_by: req.session.user.id
    });

    res.status(201).json({
      message: "Report submitted successfully!",
      reportId: created._id.toString()
    });
  } catch (error) {
    console.error("Create item error:", error.message);
    res.status(500).json({ error: "Failed to submit item report." });
  }
}

// PUT /api/items/:id
async function updateItem(req, res) {
  try {
    const itemId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const existingItem = await Item.findById(itemId);
    if (!existingItem) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(404).json({ error: "Report not found." });
    }

    const user = req.session.user;
    if (existingItem.reported_by.toString() !== user.id && user.role !== "admin") {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(403).json({ error: "You are not authorized to edit this report." });
    }

    const itemName = (req.body.item_name || "").trim();
    const type = req.body.type;
    const category = req.body.category;
    const location = (req.body.location || "").trim();
    const itemDate = req.body.item_date;
    const description = (req.body.description || "").trim();
    const collectionLocation = (req.body.collection_location || "").trim();

    if (!itemName || (type !== "lost" && type !== "found") || !location || !itemDate || !description) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Please fill in all required fields." });
    }

    if (VALID_CATEGORIES.indexOf(category) === -1) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Invalid category." });
    }

    if (type === "found" && !collectionLocation) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Collection location is required for found items." });
    }

    if (req.file) {
      deleteUploadedFile(existingItem.image_path);
      existingItem.image_path = "/uploads/" + req.file.filename;
    }

    existingItem.item_name = itemName;
    existingItem.type = type;
    existingItem.category = category;
    existingItem.location = location;
    existingItem.item_date = itemDate;
    existingItem.description = description;
    existingItem.collection_location = type === "found" ? collectionLocation : null;
    if (req.body.show_phone !== undefined) {
      existingItem.show_phone = req.body.show_phone === "true" || req.body.show_phone === true;
    }

    await existingItem.save();
    res.json({ message: "Report updated successfully." });
  } catch (error) {
    console.error("Update item error:", error.message);
    res.status(500).json({ error: "Failed to update report." });
  }
}

// DELETE /api/items/:id
async function deleteItem(req, res) {
  try {
    const itemId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ error: "Report not found." });
    }

    const user = req.session.user;
    if (item.reported_by.toString() !== user.id && user.role !== "admin") {
      return res.status(403).json({ error: "You are not authorized to delete this report." });
    }

    await Item.findByIdAndDelete(itemId);
    deleteUploadedFile(item.image_path);

    res.json({ message: "Report deleted successfully." });
  } catch (error) {
    console.error("Delete item error:", error.message);
    res.status(500).json({ error: "Failed to delete report." });
  }
}

// PATCH /api/items/:id/status
async function updateItemStatus(req, res) {
  try {
    const itemId = req.params.id;
    const newStatus = req.body.status;

    if (!mongoose.Types.ObjectId.isValid(itemId) || VALID_STATUSES.indexOf(newStatus) === -1) {
      return res.status(400).json({ error: "Invalid item ID or status." });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ error: "Report not found." });
    }

    const user = req.session.user;
    if (item.reported_by.toString() !== user.id && user.role !== "admin") {
      return res.status(403).json({ error: "You are not authorized to update this item status." });
    }

    item.status = newStatus;
    await item.save();
    res.json({ message: "Item status updated to " + newStatus + "." });
  } catch (error) {
    console.error("Update status error:", error.message);
    res.status(500).json({ error: "Failed to update item status." });
  }
}

module.exports = {
  getItems,
  getMyReports,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  updateItemStatus
};

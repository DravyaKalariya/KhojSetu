// ============================================================================
// controllers/itemController.js - Lost & Found Item CRUD + Search/Filter/Sort
// ============================================================================

const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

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

const VALID_STATUSES = ["Lost", "Found", "Claimed", "Returned"];

// Helper to parse and validate positive integer IDs
function parsePositiveId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

// Helper to remove old uploaded file from disk safely
function deleteUploadedFile(imagePath) {
  if (!imagePath) return;
  const filename = path.basename(imagePath);
  const fullPath = path.join(__dirname, "..", "uploads", filename);
  fs.unlink(fullPath, function () {
    // Ignore error if file was already removed
  });
}

// GET /api/items?type=lost|found&search=...&category=...&location=...&sort=newest|oldest
// Publicly hides reporter's private phone and email
async function getItems(req, res) {
  try {
    const type = req.query.type;
    const search = (req.query.search || "").trim();
    const category = (req.query.category || "").trim();
    const location = (req.query.location || "").trim();
    const sort = req.query.sort === "oldest" ? "ASC" : "DESC";

    let sql =
      "SELECT i.id, i.item_name, i.type, i.category, i.location, DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date, " +
      "i.image_path, i.description, i.collection_location, i.status, i.reported_by, i.created_at, " +
      "s.name AS reporter_name, s.student_id AS reporter_student_id " +
      "FROM items i JOIN students s ON i.reported_by = s.id WHERE 1=1";
    const params = [];

    if (type === "lost" || type === "found") {
      sql += " AND i.type = ?";
      params.push(type);
    }
    if (search) {
      sql += " AND i.item_name LIKE ?";
      params.push("%" + search + "%");
    }
    if (category && category !== "all") {
      sql += " AND i.category = ?";
      params.push(category);
    }
    if (location) {
      sql += " AND i.location LIKE ?";
      params.push("%" + location + "%");
    }

    sql += " ORDER BY i.item_date " + sort + ", i.id " + sort;

    const [rows] = await pool.query(sql, params);
    res.json({ items: rows });
  } catch (error) {
    console.error("Get items error:", error.message);
    res.status(500).json({ error: "Failed to fetch items." });
  }
}

// GET /api/items/my-reports - Only items reported by the logged-in student
async function getMyReports(req, res) {
  try {
    const userId = req.session.user.id;
    const [rows] = await pool.query(
      "SELECT id, item_name, type, category, location, DATE_FORMAT(item_date, '%Y-%m-%d') AS item_date, " +
        "image_path, description, collection_location, status, created_at " +
        "FROM items WHERE reported_by = ? ORDER BY created_at DESC",
      [userId]
    );
    res.json({ items: rows });
  } catch (error) {
    console.error("Get my reports error:", error.message);
    res.status(500).json({ error: "Failed to fetch your reports." });
  }
}

// GET /api/items/:id - Single item details (without exposing private phone/email)
async function getItemById(req, res) {
  try {
    const itemId = parsePositiveId(req.params.id);
    if (!itemId) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const [rows] = await pool.query(
      "SELECT i.id, i.item_name, i.type, i.category, i.location, DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date, " +
        "i.image_path, i.description, i.collection_location, i.status, i.reported_by, i.created_at, " +
        "s.name AS reporter_name, s.student_id AS reporter_student_id " +
        "FROM items i JOIN students s ON i.reported_by = s.id WHERE i.id = ?",
      [itemId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Item not found." });
    }

    res.json({ item: rows[0] });
  } catch (error) {
    console.error("Get item by ID error:", error.message);
    res.status(500).json({ error: "Failed to fetch item details." });
  }
}

// POST /api/items - Create a new lost or found item report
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
    const defaultStatus = type === "found" ? "Found" : "Lost";
    const reportedBy = req.session.user.id;

    const [result] = await pool.query(
      "INSERT INTO items (item_name, type, category, location, item_date, image_path, description, collection_location, status, reported_by) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        itemName,
        type,
        category,
        location,
        itemDate,
        imagePath,
        description,
        type === "found" ? collectionLocation : null,
        defaultStatus,
        reportedBy
      ]
    );

    res.status(201).json({
      message: "Report submitted successfully!",
      reportId: result.insertId
    });
  } catch (error) {
    console.error("Create item error:", error.message);
    res.status(500).json({ error: "Failed to submit item report." });
  }
}

// PUT /api/items/:id - Edit report (only original reporter or admin)
async function updateItem(req, res) {
  try {
    const itemId = parsePositiveId(req.params.id);
    if (!itemId) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const [existingRows] = await pool.query("SELECT * FROM items WHERE id = ?", [itemId]);
    if (existingRows.length === 0) {
      if (req.file) deleteUploadedFile(req.file.filename);
      return res.status(404).json({ error: "Report not found." });
    }

    const existingItem = existingRows[0];
    const user = req.session.user;

    if (existingItem.reported_by !== user.id && user.role !== "admin") {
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

    let finalImagePath = existingItem.image_path;
    if (req.file) {
      deleteUploadedFile(existingItem.image_path);
      finalImagePath = "/uploads/" + req.file.filename;
    }

    await pool.query(
      "UPDATE items SET item_name = ?, type = ?, category = ?, location = ?, item_date = ?, image_path = ?, description = ?, collection_location = ? WHERE id = ?",
      [
        itemName,
        type,
        category,
        location,
        itemDate,
        finalImagePath,
        description,
        type === "found" ? collectionLocation : null,
        itemId
      ]
    );

    res.json({ message: "Report updated successfully." });
  } catch (error) {
    console.error("Update item error:", error.message);
    res.status(500).json({ error: "Failed to update report." });
  }
}

// DELETE /api/items/:id - Delete report (only original reporter or admin)
async function deleteItem(req, res) {
  try {
    const itemId = parsePositiveId(req.params.id);
    if (!itemId) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const [rows] = await pool.query("SELECT * FROM items WHERE id = ?", [itemId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Report not found." });
    }

    const item = rows[0];
    const user = req.session.user;

    if (item.reported_by !== user.id && user.role !== "admin") {
      return res.status(403).json({ error: "You are not authorized to delete this report." });
    }

    await pool.query("DELETE FROM items WHERE id = ?", [itemId]);
    deleteUploadedFile(item.image_path);

    res.json({ message: "Report deleted successfully." });
  } catch (error) {
    console.error("Delete item error:", error.message);
    res.status(500).json({ error: "Failed to delete report." });
  }
}

// PATCH /api/items/:id/status - Update status (original reporter or admin)
async function updateItemStatus(req, res) {
  try {
    const itemId = parsePositiveId(req.params.id);
    const newStatus = req.body.status;

    if (!itemId || VALID_STATUSES.indexOf(newStatus) === -1) {
      return res.status(400).json({ error: "Invalid item ID or status." });
    }

    const [rows] = await pool.query("SELECT reported_by FROM items WHERE id = ?", [itemId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Report not found." });
    }

    const user = req.session.user;
    if (rows[0].reported_by !== user.id && user.role !== "admin") {
      return res.status(403).json({ error: "You are not authorized to update this item status." });
    }

    await pool.query("UPDATE items SET status = ? WHERE id = ?", [newStatus, itemId]);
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

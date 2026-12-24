// ============================================================================
// routes/itemRoutes.js - Item CRUD & Search Routes
// ============================================================================

const express = require("express");
const router = express.Router();
const itemController = require("../controllers/itemController");
const { requireAuth } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// Protected routes (must be logged in)
router.get("/", requireAuth, itemController.getItems);
router.get("/my-reports", requireAuth, itemController.getMyReports);
router.get("/:id", requireAuth, itemController.getItemById);
router.post("/", requireAuth, upload.single("image"), itemController.createItem);
router.put("/:id", requireAuth, upload.single("image"), itemController.updateItem);
router.delete("/:id", requireAuth, itemController.deleteItem);
router.patch("/:id/status", requireAuth, itemController.updateItemStatus);

module.exports = router;

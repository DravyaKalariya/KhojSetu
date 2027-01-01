// ============================================================================
// routes/notificationRoutes.js - Student Notification Routes
// ============================================================================

const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const { requireAuth } = require("../middleware/authMiddleware");

router.get("/", requireAuth, notificationController.getMyNotifications);
router.patch("/read-all", requireAuth, notificationController.markAllAsRead);
router.patch("/:id/read", requireAuth, notificationController.markAsRead);

module.exports = router;

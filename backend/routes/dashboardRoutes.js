// ============================================================================
// routes/dashboardRoutes.js - Dashboard Statistics Route
// ============================================================================

const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const { requireAuth } = require("../middleware/authMiddleware");

router.get("/stats", requireAuth, dashboardController.getDashboardStats);

module.exports = router;

// ============================================================================
// routes/adminRoutes.js - Administrator-Only API Routes
// ============================================================================

const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { requireAdmin } = require("../middleware/authMiddleware");

router.get("/students", requireAdmin, adminController.getAllStudents);
router.get("/items", requireAdmin, adminController.getAllItemsAdmin);
router.get("/claims", requireAdmin, adminController.getAllClaimsAdmin);
router.patch("/claims/:id", requireAdmin, adminController.reviewClaim);
router.delete("/items/:id", requireAdmin, adminController.deleteItemAdmin);

module.exports = router;

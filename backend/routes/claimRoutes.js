// ============================================================================
// routes/claimRoutes.js - Student Claim Routes
// ============================================================================

const express = require("express");
const router = express.Router();
const claimController = require("../controllers/claimController");
const { requireAuth } = require("../middleware/authMiddleware");

router.post("/", requireAuth, claimController.createClaim);
router.get("/my-claims", requireAuth, claimController.getMyClaims);

module.exports = router;

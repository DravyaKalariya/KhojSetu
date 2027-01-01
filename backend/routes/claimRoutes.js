// ============================================================================
// routes/claimRoutes.js - Direct Student-to-Student Contact Request Routes
// ============================================================================

const express = require("express");
const router = express.Router();
const claimController = require("../controllers/claimController");
const { requireAuth } = require("../middleware/authMiddleware");

router.post("/", requireAuth, claimController.createClaim);
router.get("/my-claims", requireAuth, claimController.getMyClaims);
router.get("/incoming", requireAuth, claimController.getIncomingRequests);
router.patch("/:id/respond", requireAuth, claimController.respondToRequest);
router.delete("/:id", requireAuth, claimController.cancelClaim);

module.exports = router;

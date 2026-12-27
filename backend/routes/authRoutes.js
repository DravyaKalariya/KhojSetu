// ============================================================================
// routes/authRoutes.js - Authentication API Routes
// ============================================================================

const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { rateLimitAuth } = require("../middleware/authMiddleware");

router.post("/register", authController.register);
router.post("/login", rateLimitAuth, authController.login);
router.post("/verify-login-otp", rateLimitAuth, authController.verifyLoginOtp);
router.post("/verify-otp", rateLimitAuth, authController.verifyLoginOtp);
router.post("/resend-login-otp", rateLimitAuth, authController.resendLoginOtp);
router.post("/logout", authController.logout);
router.get("/me", authController.getCurrentUser);

module.exports = router;

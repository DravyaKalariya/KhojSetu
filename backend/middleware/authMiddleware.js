// ============================================================================
// middleware/authMiddleware.js - Protect private & admin API routes
// ============================================================================

// Ensure the user has an active login session
function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: "Authentication required. Please log in." });
  }
  next();
}

// Ensure the logged-in user has the 'admin' role
function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: "Authentication required. Please log in." });
  }
  if (req.session.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied. Administrator role required." });
  }
  next();
}

// Simple in-memory rate limiter for login & OTP endpoints (max 20 requests / 15 min per IP)
const authAttempts = new Map();

function rateLimitAuth(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || "unknown";
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxRequests = 20;

  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (entry.count >= maxRequests) {
    return res.status(429).json({
      error: "Too many authentication attempts. Please try again later."
    });
  }

  entry.count += 1;
  next();
}

module.exports = {
  requireAuth,
  requireAdmin,
  rateLimitAuth
};

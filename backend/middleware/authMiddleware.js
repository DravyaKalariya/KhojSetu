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

module.exports = {
  requireAuth,
  requireAdmin
};

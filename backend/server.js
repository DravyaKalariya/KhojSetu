// ============================================================================
// server.js - Main Express Application for KhojSetu
// ============================================================================

const path = require("path");
const express = require("express");
const session = require("express-session");
require("dotenv").config();

const { testDatabaseConnection } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const itemRoutes = require("./routes/itemRoutes");
const claimRoutes = require("./routes/claimRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const isProduction = process.env.NODE_ENV === "production";

// 1. CORS Middleware so VS Code Live Server (port 5500) can send session cookies
const allowedOrigins = [
  process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5500",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:" + PORT
];

app.use(function (req, res, next) {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.indexOf(origin) !== -1) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

// 2. Parse JSON & URL-encoded request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Configure Server-Side Sessions
// Note: In production, use HTTPS (secure: true) and a persistent session store (e.g. MySQL session store).
app.use(
  session({
    name: "khojsetu.sid",
    secret: process.env.SESSION_SECRET || "khojsetu_dev_secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      maxAge: 1000 * 60 * 60 * 24 // 24 hours
    }
  })
);

// 4. Serve uploaded item images and static frontend files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(express.static(path.join(__dirname, "..", "frontend")));

// 5. Mount REST API Routes
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/admin", adminRoutes);

// 6. Health check endpoint
app.get("/api/health", function (req, res) {
  res.json({ ok: true, message: "KhojSetu API is running." });
});

// 7. Global error handler (including Multer upload errors)
app.use(function (err, req, res, next) {
  console.error("Server Error:", err.message);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "Uploaded image is too large. Max size is 2 MB." });
  }
  res.status(err.status || 500).json({ error: err.message || "Internal server error." });
});

// Start Server
app.listen(PORT, function () {
  console.log("KhojSetu server running at http://localhost:" + PORT);
  testDatabaseConnection();
});

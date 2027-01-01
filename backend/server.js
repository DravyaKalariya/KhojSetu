// ============================================================================
// server.js - Main Express Application for KhojSetu (MongoDB + Mongoose)
// ============================================================================

const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
require("dotenv").config();

const { connectDB, mongoose } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const itemRoutes = require("./routes/itemRoutes");
const claimRoutes = require("./routes/claimRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const isProduction = process.env.NODE_ENV === "production";

// 1. CORS Middleware (explicit origins + credentials: true)
const allowedOrigins = [
  process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5500",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:" + PORT,
  "http://127.0.0.1:" + PORT
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (
        !origin ||
        allowedOrigins.indexOf(origin) !== -1 ||
        (!isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
      ) {
        callback(null, true);
      } else {
        callback(new Error("CORS policy blocked origin: " + origin));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
  })
);

// 2. Parse JSON & URL-encoded request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Configure Server-Side Sessions (persisted in MongoDB for 30 days)
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const sessionConfig = {
  name: "khojsetu.sid",
  secret: process.env.SESSION_SECRET || "khojsetu_dev_secret",
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    maxAge: 1000 * SESSION_TTL_SECONDS // 30 days
  }
};

if (process.env.MONGODB_URI) {
  sessionConfig.store = MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    dbName: "khojsetu",
    collectionName: "sessions",
    ttl: SESSION_TTL_SECONDS
  });
}

app.use(session(sessionConfig));

// 4. Ensure uploads directory exists and serve uploaded item images + static frontend
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use("/uploads", express.static(uploadsDir));
app.use(express.static(path.join(__dirname, "..", "frontend")));

// 5. Mount REST API Routes
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// 6. Health check endpoint (verifies server + MongoDB connectivity safely)
app.get("/api/health", function (req, res) {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(isDbConnected ? 200 : 503).json({
    ok: isDbConnected,
    server: "running",
    database: isDbConnected ? "connected" : "disconnected",
    message: isDbConnected
      ? "KhojSetu API and MongoDB database are running."
      : "Backend server is running, but MongoDB is not connected."
  });
});

// 7. Global error handler (including Multer upload errors)
app.use(function (err, req, res, next) {
  console.error("Server Error:", err.message);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "Uploaded image is too large. Max size is 2 MB." });
  }
  res.status(err.status || 500).json({ error: err.message || "Internal server error." });
});

// Start Server and connect to MongoDB
const server = app.listen(PORT, function () {
  console.log("KhojSetu server running at http://localhost:" + PORT);
  connectDB();
});

server.on("error", function (error) {
  if (error.code === "EADDRINUSE") {
    console.error("Port " + PORT + " is already in use by another application.");
    console.error("Stop the other process or change PORT in backend/.env.");
  } else {
    console.error("Server startup error:", error.message);
  }
  process.exit(1);
});

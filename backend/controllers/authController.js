// ============================================================================
// controllers/authController.js - Registration, Login, Logout & Session (MongoDB)
// ============================================================================

const bcrypt = require("bcrypt");
const Student = require("../models/Student");

// POST /api/auth/register
async function register(req, res) {
  try {
    const name = (req.body.name || "").trim();
    const studentId = (req.body.student_id || "").trim().toUpperCase();
    const email = (req.body.email || "").trim().toLowerCase();
    const phone = (req.body.phone || "").trim();
    const password = req.body.password || "";
    const confirmPassword = req.body.confirm_password || "";

    if (!name || !studentId || !email || !phone || !password || !confirmPassword) {
      return res.status(400).json({ error: "All registration fields are required." });
    }

    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({ error: "Contact number must be 10 digits." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match." });
    }

    // Check duplicate Student ID and Email separately
    const existingStudentId = await Student.findOne({ student_id: studentId });
    if (existingStudentId) {
      return res.status(409).json({ error: "This student ID is already registered." });
    }

    const existingEmail = await Student.findOne({ email: email });
    if (existingEmail) {
      return res.status(409).json({ error: "This email is already registered." });
    }

    // Hash password securely with bcrypt (10 salt rounds)
    const passwordHash = await bcrypt.hash(password, 10);

    // Always assign role 'student' on public registration
    await Student.create({
      name: name,
      student_id: studentId,
      email: email,
      phone: phone,
      password_hash: passwordHash,
      role: "student"
    });

    res.status(201).json({
      message: "Account created successfully! Please log in."
    });
  } catch (error) {
    console.error("Register error:", error.message);
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const identifier = (req.body.identifier || "").trim();
    const password = req.body.password || "";

    if (!identifier || !password) {
      return res.status(400).json({ error: "Student ID/Email and password are required." });
    }

    const user = await Student.findOne({
      $or: [
        { student_id: identifier.toUpperCase() },
        { email: identifier.toLowerCase() }
      ]
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid Student ID/Email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid Student ID/Email or password." });
    }

    // Store safe user info in session (never store password_hash in session)
    const userSessionData = {
      id: user._id.toString(),
      name: user.name,
      student_id: user.student_id,
      email: user.email,
      phone: user.phone,
      role: user.role
    };

    req.session.user = userSessionData;

    res.json({
      message: "Login successful.",
      user: userSessionData
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ error: "Login failed due to a server error." });
  }
}

// POST /api/auth/logout
function logout(req, res) {
  req.session.destroy(function (err) {
    if (err) {
      return res.status(500).json({ error: "Could not log out cleanly." });
    }
    res.clearCookie("khojsetu.sid");
    res.json({ message: "Logged out successfully." });
  });
}

// GET /api/auth/me
function getCurrentUser(req, res) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: "Not logged in." });
  }
  res.json({ user: req.session.user });
}

module.exports = {
  register,
  login,
  logout,
  getCurrentUser
};

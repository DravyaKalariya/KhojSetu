// ============================================================================
// controllers/authController.js - Registration, Login, Logout & Session (MongoDB)
// ============================================================================

const crypto = require("crypto");
const bcrypt = require("bcrypt");
const Student = require("../models/Student");
const LoginOtp = require("../models/LoginOtp");
const { sendLoginOtpEmail } = require("../services/emailService");

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(otp) {
  const secret = process.env.SESSION_SECRET || "khojsetu_otp_secret";
  return crypto.createHmac("sha256", secret).update(otp).digest("hex");
}

function timingSafeCompare(hexA, hexB) {
  const bufA = Buffer.from(hexA, "hex");
  const bufB = Buffer.from(hexB, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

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

    // Generate a secure 6-digit OTP, hash it, and store in temporary LoginOtp collection
    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(otp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    await LoginOtp.findOneAndUpdate(
      { student_id: user._id },
      {
        student_id: user._id,
        otp_hash: otpHash,
        expires_at: expiresAt,
        attempts: 0,
        last_sent_at: now,
        created_at: now
      },
      { upsert: true, new: true }
    );

    try {
      await sendLoginOtpEmail(user.email, user.name, otp);
    } catch (mailError) {
      // Clean up pending OTP if email delivery fails
      await LoginOtp.deleteOne({ student_id: user._id });
      if (req.session) delete req.session.pendingOtpUserId;
      return res.status(500).json({ error: "Failed to send OTP email. Please check SMTP configuration." });
    }

    // Store only temporary pending user ID in session (not full authenticated user)
    req.session.pendingOtpUserId = user._id.toString();

    res.json({
      otpRequired: true,
      email: user.email,
      message: "OTP sent successfully. Please check your email."
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ error: "Failed to send OTP email. Please check SMTP configuration." });
  }
}

// POST /api/auth/verify-login-otp
async function verifyLoginOtp(req, res) {
  try {
    const otp = (req.body.otp || "").trim();
    const email = (req.body.email || "").trim().toLowerCase();
    const pendingUserId = req.session ? req.session.pendingOtpUserId : null;

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: "Please enter a valid 6-digit OTP." });
    }

    let user = null;
    if (pendingUserId) {
      user = await Student.findById(pendingUserId);
    } else if (email) {
      user = await Student.findOne({ email: email });
    }

    if (!user) {
      return res.status(401).json({ error: "No pending login verification found. Please log in again." });
    }

    const otpRecord = await LoginOtp.findOne({ student_id: user._id });
    if (!otpRecord) {
      return res.status(400).json({ error: "No active OTP found. Please log in again." });
    }

    if (otpRecord.expires_at < new Date()) {
      await LoginOtp.deleteOne({ _id: otpRecord._id });
      return res.status(401).json({ error: "OTP has expired. Please request a new one." });
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await LoginOtp.deleteOne({ _id: otpRecord._id });
      return res.status(429).json({ error: "Maximum incorrect OTP attempts exceeded. Please log in again." });
    }

    const submittedHash = hashOtp(otp);
    const isOtpValid = timingSafeCompare(submittedHash, otpRecord.otp_hash);

    if (!isOtpValid) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = MAX_OTP_ATTEMPTS - otpRecord.attempts;
      return res.status(401).json({
        error: remaining > 0
          ? "Invalid OTP. " + remaining + " attempt(s) remaining."
          : "Maximum incorrect OTP attempts exceeded. Please log in again."
      });
    }

    // OTP valid: remove temporary verification record and create authenticated session
    await LoginOtp.deleteOne({ _id: otpRecord._id });
    delete req.session.pendingOtpUserId;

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
      user: userSessionData,
      redirectTo: user.role === "admin" ? "admin.html" : "dashboard.html"
    });
  } catch (error) {
    console.error("Verify OTP error:", error.message);
    res.status(500).json({ error: "OTP verification failed." });
  }
}

// POST /api/auth/resend-login-otp
async function resendLoginOtp(req, res) {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const pendingUserId = req.session ? req.session.pendingOtpUserId : null;

    let user = null;
    if (pendingUserId) {
      user = await Student.findById(pendingUserId);
    } else if (email) {
      user = await Student.findOne({ email: email });
    }

    if (!user) {
      return res.status(401).json({ error: "No pending login verification found. Please log in again." });
    }

    const existingOtp = await LoginOtp.findOne({ student_id: user._id });
    const now = new Date();

    if (existingOtp && now - existingOtp.last_sent_at < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existingOtp.last_sent_at)) / 1000);
      return res.status(429).json({
        error: "Please wait " + waitSec + " seconds before requesting a new OTP."
      });
    }

    const newOtp = String(crypto.randomInt(100000, 1000000));
    const newHash = hashOtp(newOtp);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    await LoginOtp.findOneAndUpdate(
      { student_id: user._id },
      {
        student_id: user._id,
        otp_hash: newHash,
        expires_at: expiresAt,
        attempts: 0,
        last_sent_at: now,
        created_at: now
      },
      { upsert: true, new: true }
    );

    await sendLoginOtpEmail(user.email, user.name, newOtp);
    req.session.pendingOtpUserId = user._id.toString();

    res.json({
      message: "OTP sent successfully. Please check your email."
    });
  } catch (error) {
    console.error("Resend OTP error:", error.message);
    res.status(500).json({ error: "Failed to resend OTP." });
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
  verifyLoginOtp,
  resendLoginOtp,
  logout,
  getCurrentUser
};

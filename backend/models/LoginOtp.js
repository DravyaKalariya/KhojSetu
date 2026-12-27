// ============================================================================
// models/LoginOtp.js - Temporary Login OTP Verification Store
// ============================================================================

const mongoose = require("mongoose");

const loginOtpSchema = new mongoose.Schema({
  student_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true,
    unique: true
  },
  otp_hash: {
    type: String,
    required: true
  },
  expires_at: {
    type: Date,
    required: true
  },
  attempts: {
    type: Number,
    default: 0
  },
  last_sent_at: {
    type: Date,
    default: Date.now
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("LoginOtp", loginOtpSchema);

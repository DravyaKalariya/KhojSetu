// ============================================================================
// services/emailService.js - Nodemailer SMTP Service for KhojSetu Login OTP
// ============================================================================

const nodemailer = require("nodemailer");

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass || user === "your_email@gmail.com") {
    return null;
  }

  return nodemailer.createTransport({
    host: host,
    port: port,
    secure: secure,
    auth: {
      user: user,
      pass: pass
    }
  });
}

async function sendLoginOtpEmail(toEmail, studentName, otp) {
  const transporter = createTransporter();

  if (!transporter) {
    throw new Error("SMTP email service is not configured in backend/.env.");
  }

  const fromAddress = process.env.EMAIL_FROM || '"KhojSetu Campus Portal" <' + process.env.SMTP_USER + ">";

  try {
    await transporter.sendMail({
      from: fromAddress,
      to: toEmail,
      subject: "KhojSetu — Your Login Verification OTP",
      text:
        "Hello " +
        studentName +
        ",\n\n" +
        "Your KhojSetu login verification OTP is: " +
        otp +
        "\n\n" +
        "This OTP will expire in 5 minutes.\n" +
        "Security Warning: Do not share this OTP with anyone.\n\n" +
        "— KhojSetu Campus Lost & Found",
      html:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #dbe3ef;border-radius:12px;overflow:hidden;">' +
          '<div style="background:#101B32;padding:20px 24px;border-bottom:3px solid #D9B52F;">' +
            '<h1 style="margin:0;color:#FFFFFF;font-size:22px;">Khoj<span style="color:#D9B52F;">Setu</span></h1>' +
            '<p style="margin:4px 0 0;color:#cbd5e1;font-size:13px;">Lost on Campus? Let\'s Find It.</p>' +
          '</div>' +
          '<div style="padding:24px;background:#FFFFFF;color:#101B32;">' +
            '<p style="margin:0 0 12px;">Hello <strong>' + studentName + '</strong>,</p>' +
            '<p style="margin:0 0 16px;">Use the following 6-digit One-Time Password (OTP) to complete your login:</p>' +
            '<div style="background:#F3F5FB;border:1px solid #23428C;border-radius:8px;padding:14px;text-align:center;margin-bottom:16px;">' +
              '<span style="font-size:28px;font-weight:700;letter-spacing:6px;color:#23428C;">' + otp + '</span>' +
            '</div>' +
            '<p style="margin:0 0 8px;font-size:14px;color:#475569;">This OTP is valid for <strong>5 minutes</strong>.</p>' +
            '<p style="margin:0;font-size:13px;color:#991b1b;background:#fee2e2;padding:10px 12px;border-radius:6px;">' +
              '<strong>Security Warning:</strong> Never share this OTP with anyone. KhojSetu staff will never ask for your OTP.' +
            '</p>' +
          '</div>' +
        '</div>'
    });
  } catch (smtpError) {
    // Log safe SMTP diagnostics without exposing passwords or OTPs
    console.error("SMTP sendMail failed:", {
      code: smtpError.code || "UNKNOWN",
      responseCode: smtpError.responseCode || null,
      command: smtpError.command || null,
      message: smtpError.message
    });
    throw smtpError;
  }

  return { devFallback: false };
}

module.exports = {
  sendLoginOtpEmail
};

// ============================================================================
// utils/mailer.js - Nodemailer helper for sending 6-digit login OTP emails
// ============================================================================

const nodemailer = require("nodemailer");

async function sendLoginOtpEmail(toEmail, studentName, otp) {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  // If SMTP credentials are not configured yet, log OTP to server console for testing
  if (!emailUser || !emailPass || emailUser === "your_email@gmail.com") {
    console.log("--------------------------------------------------");
    console.log("[DEV OTP] To:", toEmail, "| Name:", studentName);
    console.log("[DEV OTP] 6-digit Login OTP:", otp);
    console.log("--------------------------------------------------");
    return { devFallback: true };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailUser,
      pass: emailPass
    }
  });

  await transporter.sendMail({
    from: '"KhojSetu Campus Portal" <' + emailUser + ">",
    to: toEmail,
    subject: "KhojSetu Login Verification OTP",
    text:
      "Hello " +
      studentName +
      ",\n\nYour KhojSetu login OTP is: " +
      otp +
      "\nThis code expires in 5 minutes.\n\nIf you did not request this, please ignore this email.",
    html:
      "<p>Hello <strong>" +
      studentName +
      "</strong>,</p>" +
      "<p>Your KhojSetu login verification OTP is:</p>" +
      "<h2 style='letter-spacing:4px;color:#172554;'>" +
      otp +
      "</h2>" +
      "<p>This code expires in <strong>5 minutes</strong>.</p>"
  });

  return { devFallback: false };
}

module.exports = {
  sendLoginOtpEmail
};

// ============================================================================
// frontend/js/auth.js - Login & Student Registration via Backend API
// ============================================================================

document.addEventListener("DOMContentLoaded", function () {
  var loginForm = document.getElementById("loginForm");
  var registerForm = document.getElementById("registerForm");

  // If already logged in, redirect from index.html or register.html to dashboard
  if (loginForm || registerForm) {
    apiRequest("/api/auth/me", { method: "GET" })
      .then(function (data) {
        if (data && data.user) {
          window.location.href = data.user.role === "admin" ? "admin.html" : "dashboard.html";
        }
      })
      .catch(function () {
        // Not logged in — stay on login/register page
      });
  }

  // Handle Login Form (Step 1: Credentials -> Step 2: Email OTP)
  var pendingOtpEmail = "";
  var otpForm = document.getElementById("otpForm");
  var backToLoginBtn = document.getElementById("backToLoginBtn");

  if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      var identifier = document.getElementById("identifier").value.trim();
      var password = document.getElementById("loginPassword").value;

      if (!identifier || !password) {
        showToast("Please enter your Student ID/Email and password.", "error");
        return;
      }

      var submitBtn = document.getElementById("loginSubmitBtn");
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending OTP...";

      try {
        var data = await apiRequest("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ identifier: identifier, password: password })
        });

        if (data.otpRequired && otpForm) {
          pendingOtpEmail = data.email;
          loginForm.classList.add("hidden");
          otpForm.classList.remove("hidden");
          document.getElementById("otpSentInfo").textContent =
            "Enter the 6-digit OTP sent to " + data.email + ".";
          showToast(data.message, "success");
          submitBtn.disabled = false;
          submitBtn.textContent = "Login";
          return;
        }

        showToast("Login successful! Redirecting...", "success");
        setTimeout(function () {
          window.location.href = data.user.role === "admin" ? "admin.html" : "dashboard.html";
        }, 450);
      } catch (error) {
        showToast(error.message, "error");
        submitBtn.disabled = false;
        submitBtn.textContent = "Login";
      }
    });
  }

  if (otpForm) {
    otpForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      var otp = document.getElementById("otpInput").value.trim();
      if (!/^\d{6}$/.test(otp)) {
        showToast("Please enter a valid 6-digit OTP.", "error");
        return;
      }

      var otpBtn = document.getElementById("otpSubmitBtn");
      otpBtn.disabled = true;
      otpBtn.textContent = "Verifying...";

      try {
        var data = await apiRequest("/api/auth/verify-otp", {
          method: "POST",
          body: JSON.stringify({ email: pendingOtpEmail, otp: otp })
        });

        showToast("Login successful! Redirecting...", "success");
        setTimeout(function () {
          window.location.href = data.user.role === "admin" ? "admin.html" : "dashboard.html";
        }, 450);
      } catch (error) {
        showToast(error.message, "error");
        otpBtn.disabled = false;
        otpBtn.textContent = "Verify OTP & Login";
      }
    });
  }

  if (backToLoginBtn && otpForm && loginForm) {
    backToLoginBtn.addEventListener("click", function () {
      otpForm.classList.add("hidden");
      loginForm.classList.remove("hidden");
      document.getElementById("otpInput").value = "";
    });
  }

  var resendOtpBtn = document.getElementById("resendOtpBtn");
  if (resendOtpBtn) {
    resendOtpBtn.addEventListener("click", async function () {
      resendOtpBtn.disabled = true;
      try {
        var res = await apiRequest("/api/auth/resend-login-otp", {
          method: "POST",
          body: JSON.stringify({ email: pendingOtpEmail })
        });
        showToast(res.message || "OTP sent successfully. Please check your email.", "success");
      } catch (error) {
        showToast(error.message, "error");
      } finally {
        setTimeout(function () {
          resendOtpBtn.disabled = false;
        }, 60000);
      }
    });
  }

  // Handle Student Registration Form
  if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      var name = document.getElementById("regName").value.trim();
      var studentId = document.getElementById("regStudentId").value.trim().toUpperCase();
      var email = document.getElementById("regEmail").value.trim();
      var phone = document.getElementById("regPhone").value.trim();
      var password = document.getElementById("regPassword").value;
      var confirmPassword = document.getElementById("regConfirmPassword").value;

      if (!name || !studentId || !email || !phone || !password || !confirmPassword) {
        showToast("Please fill in all required fields.", "error");
        return;
      }

      if (!/^\d{10}$/.test(phone)) {
        showToast("Contact number must be 10 digits.", "error");
        return;
      }

      if (password.length < 6) {
        showToast("Password must be at least 6 characters long.", "error");
        return;
      }

      if (password !== confirmPassword) {
        showToast("Passwords do not match.", "error");
        return;
      }

      var submitBtn = document.getElementById("registerSubmitBtn");
      submitBtn.disabled = true;
      submitBtn.textContent = "Creating Account...";

      try {
        var res = await apiRequest("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: name,
            student_id: studentId,
            email: email,
            phone: phone,
            password: password,
            confirm_password: confirmPassword
          })
        });

        showToast(res.message || "Account created successfully! Please log in.", "success");
        setTimeout(function () {
          window.location.href = "index.html";
        }, 900);
      } catch (error) {
        showToast(error.message, "error");
        submitBtn.disabled = false;
        submitBtn.textContent = "Create Account";
      }
    });
  }
});

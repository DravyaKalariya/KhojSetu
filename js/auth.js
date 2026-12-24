/* ==========================================================================
   auth.js - Demo Student Login & Logout for KhojSetu
   Important: This is a frontend-only demo login using Local Storage.
   It is NOT secure authentication because there is no backend server.
   ========================================================================== */

// Redirect to dashboard if already logged in on the landing page
function redirectIfLoggedIn() {
  var user = getLoggedInUser();
  if (user) {
    window.location.href = "dashboard.html";
  }
}

// Protect internal pages: redirect to index.html if not logged in
function requireAuth() {
  var user = getLoggedInUser();
  if (!user) {
    window.location.href = "index.html";
    return null;
  }
  return user;
}

// Log out the current student and return to landing page
function logoutUser() {
  clearLoggedInUser();
  window.location.href = "index.html";
}

// Initialize login form and demo login button on index.html
document.addEventListener("DOMContentLoaded", function () {
  var loginForm = document.getElementById("loginForm");
  var demoLoginBtn = document.getElementById("demoLoginBtn");

  if (!loginForm) {
    return;
  }

  redirectIfLoggedIn();

  // Handle standard demo login form submission
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    var studentNameInput = document.getElementById("studentName");
    var studentIdInput = document.getElementById("studentId");
    var passwordInput = document.getElementById("studentPassword");

    var studentName = studentNameInput.value.trim();
    var studentId = studentIdInput.value.trim().toUpperCase();
    var password = passwordInput.value.trim();

    if (!studentId || !password) {
      showToast("Please enter both Student ID and Password.", "error");
      return;
    }

    if (password.length < 4) {
      showToast("Password must be at least 4 characters long.", "error");
      return;
    }

    // Use entered name or a friendly fallback based on Student ID
    var finalName = studentName !== "" ? studentName : "Student (" + studentId + ")";

    saveLoggedInUser({
      name: finalName,
      studentId: studentId
    });

    showToast("Login successful! Redirecting to dashboard...", "success");
    setTimeout(function () {
      window.location.href = "dashboard.html";
    }, 500);
  });

  // Handle one-click Demo Login button
  if (demoLoginBtn) {
    demoLoginBtn.addEventListener("click", function () {
      document.getElementById("studentName").value = "Aarav Sharma";
      document.getElementById("studentId").value = "CSE2026001";
      document.getElementById("studentPassword").value = "campus123";

      saveLoggedInUser({
        name: "Aarav Sharma",
        studentId: "CSE2026001"
      });

      showToast("Signed in with Demo Student account.", "success");
      setTimeout(function () {
        window.location.href = "dashboard.html";
      }, 500);
    });
  }
});

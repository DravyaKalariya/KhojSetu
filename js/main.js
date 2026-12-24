/* ==========================================================================
   main.js - Shared UI logic: Theme toggle, Mobile menu, Toasts,
             Confirm dialog, Back-to-top, Dashboard stats & Help FAQs
   ========================================================================== */

// Apply saved light/dark theme immediately
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  var toggleBtn = document.getElementById("themeToggleBtn");
  if (toggleBtn) {
    toggleBtn.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
  }
}

// Show a temporary toast notification in the bottom-right corner
function showToast(message, type) {
  var container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  var toast = document.createElement("div");
  toast.className = "toast" + (type === "error" ? " toast-error" : "");
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(function () {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 3200);
}

// Show a simple confirmation modal before destructive actions (e.g., delete)
function showConfirmDialog(message, onConfirm) {
  var backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  var modal = document.createElement("div");
  modal.className = "modal";
  modal.style.maxWidth = "420px";

  modal.innerHTML =
    '<div class="modal-header">' +
      '<h3>Confirm Action</h3>' +
      '<button type="button" class="modal-close" id="confirmCloseBtn">&times;</button>' +
    '</div>' +
    '<p style="margin-bottom: 1.25rem; color: var(--text-secondary);">' + escapeHtml(message) + '</p>' +
    '<div class="form-actions" style="justify-content: flex-end; margin-top: 0;">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="confirmCancelBtn">Cancel</button>' +
      '<button type="button" class="btn btn-danger btn-sm" id="confirmOkBtn">Yes, Confirm</button>' +
    '</div>';

  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  function closeModal() {
    if (backdrop.parentNode) {
      backdrop.parentNode.removeChild(backdrop);
    }
  }

  document.getElementById("confirmCloseBtn").addEventListener("click", closeModal);
  document.getElementById("confirmCancelBtn").addEventListener("click", closeModal);
  document.getElementById("confirmOkBtn").addEventListener("click", function () {
    closeModal();
    if (typeof onConfirm === "function") {
      onConfirm();
    }
  });
}

// Escape HTML special characters to prevent XSS when inserting user text
function escapeHtml(text) {
  if (text === null || text === undefined) {
    return "";
  }
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Return the CSS class for a status badge
function getStatusBadgeClass(status) {
  if (status === "Lost") return "badge-lost";
  if (status === "Found") return "badge-found";
  if (status === "Claimed") return "badge-claimed";
  if (status === "Returned") return "badge-returned";
  return "badge-found";
}

// Render Dashboard statistics and recent items if on dashboard.html
function initDashboardPage() {
  var welcomeNameEl = document.getElementById("welcomeStudentName");
  if (!welcomeNameEl) {
    return;
  }

  var user = requireAuth();
  if (!user) return;

  welcomeNameEl.textContent = "Welcome, " + user.name + "!";
  var studentIdDisplay = document.getElementById("welcomeStudentId");
  if (studentIdDisplay) {
    studentIdDisplay.textContent = "Student ID: " + user.studentId;
  }

  var items = getAllItems();
  var lostCount = 0;
  var foundCount = 0;
  var returnedCount = 0;

  for (var i = 0; i < items.length; i++) {
    if (items[i].type === "lost") {
      lostCount++;
    } else if (items[i].type === "found") {
      foundCount++;
    }
    if (items[i].status === "Returned") {
      returnedCount++;
    }
  }

  document.getElementById("statTotal").textContent = items.length;
  document.getElementById("statLost").textContent = lostCount;
  document.getElementById("statFound").textContent = foundCount;
  document.getElementById("statReturned").textContent = returnedCount;

  // Render up to 3 most recent items
  var recentGrid = document.getElementById("recentItemsGrid");
  if (recentGrid) {
    recentGrid.innerHTML = "";
    var limit = items.length < 3 ? items.length : 3;

    if (limit === 0) {
      recentGrid.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1;">' +
          '<div class="empty-state-icon">📦</div>' +
          '<h3>No items reported yet</h3>' +
          '<p>Be the first to report a lost or found campus item.</p>' +
        '</div>';
      return;
    }

    for (var j = 0; j < limit; j++) {
      var item = items[j];
      var imgSrc = item.image ? item.image : getPlaceholderImage(item.category);
      var card = document.createElement("article");
      card.className = "item-card";
      card.innerHTML =
        '<img src="' + imgSrc + '" alt="' + escapeHtml(item.name) + '" class="item-card-img">' +
        '<div class="item-card-body">' +
          '<div class="item-card-top">' +
            '<h3 class="item-title">' + escapeHtml(item.name) + '</h3>' +
            '<span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + '</span>' +
          '</div>' +
          '<div class="item-meta">' +
            '<span><strong>Category:</strong> ' + escapeHtml(item.category) + '</span>' +
            '<span><strong>Location:</strong> ' + escapeHtml(item.location) + '</span>' +
            '<span><strong>Date:</strong> ' + escapeHtml(item.date) + '</span>' +
          '</div>' +
          '<p class="item-desc">' + escapeHtml(item.description.slice(0, 85)) + (item.description.length > 85 ? "..." : "") + '</p>' +
          '<div class="item-card-actions">' +
            '<a href="' + (item.type === "lost" ? "lost.html" : "found.html") + '" class="btn btn-outline btn-sm">View in ' + (item.type === "lost" ? "Lost" : "Found") + ' Items</a>' +
          '</div>' +
        '</div>';
      recentGrid.appendChild(card);
    }
  }
}

// Initialize FAQ accordion on help.html
function initHelpAccordion() {
  var faqList = document.querySelector(".faq-list");
  if (!faqList) return;

  var user = requireAuth();
  if (!user) return;

  var faqButtons = document.querySelectorAll(".faq-question");
  for (var i = 0; i < faqButtons.length; i++) {
    faqButtons[i].addEventListener("click", function () {
      var parent = this.parentElement;
      parent.classList.toggle("open");
      var icon = this.querySelector(".faq-icon");
      if (icon) {
        icon.textContent = parent.classList.contains("open") ? "−" : "+";
      }
    });
  }
}

// Run shared initialization when DOM is ready
document.addEventListener("DOMContentLoaded", function () {
  initializeSampleData();
  applyTheme(getSavedTheme());

  // Theme toggle button
  var themeToggleBtn = document.getElementById("themeToggleBtn");
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", function () {
      var current = getSavedTheme();
      var next = current === "dark" ? "light" : "dark";
      saveTheme(next);
      applyTheme(next);
    });
  }

  // Mobile hamburger menu toggle
  var hamburgerBtn = document.getElementById("hamburgerBtn");
  var navLinks = document.getElementById("navLinks");
  if (hamburgerBtn && navLinks) {
    hamburgerBtn.addEventListener("click", function () {
      navLinks.classList.toggle("open");
    });
  }

  // Logout button in navigation bar
  var logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      logoutUser();
    });
  }

  // Back to Top button
  var backToTopBtn = document.getElementById("backToTopBtn");
  if (backToTopBtn) {
    window.addEventListener("scroll", function () {
      if (window.scrollY > 250) {
        backToTopBtn.classList.add("show");
      } else {
        backToTopBtn.classList.remove("show");
      }
    });

    backToTopBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  initDashboardPage();
  initHelpAccordion();
});

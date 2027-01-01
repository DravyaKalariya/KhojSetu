// ============================================================================
// frontend/js/main.js - Shared API helper, Auth Guard, Theme, Toasts & Dashboard
// ============================================================================

// Match the current hostname (localhost or 127.0.0.1) so session cookies stay same-site
var API_HOST = window.location.hostname || "localhost";
var API_BASE_URL =
  window.location.port === "5000" ? "" : "http://" + API_HOST + ":5000";

var ITEM_CATEGORIES = [
  "Electronics",
  "Books",
  "ID Cards",
  "Bags",
  "Accessories",
  "Clothing",
  "Stationery",
  "Keys",
  "Others"
];

// Reusable fetch wrapper that sends session cookies and handles network + JSON errors
async function apiRequest(endpoint, options) {
  var config = options || {};
  config.credentials = "include";

  if (!config.headers) {
    config.headers = {};
  }

  // Only set JSON content-type when body is not FormData
  if (config.body && !(config.body instanceof FormData) && !config.headers["Content-Type"]) {
    config.headers["Content-Type"] = "application/json";
  }

  var response;
  try {
    response = await fetch(API_BASE_URL + endpoint, config);
  } catch (networkError) {
    // Log technical error for developers, show friendly message to the student
    console.error("Network error calling " + API_BASE_URL + endpoint + ":", networkError);
    throw new Error("Unable to connect to the server. Make sure the backend server is running.");
  }

  var data = {};
  try {
    data = await response.json();
  } catch (e) {
    data = {};
  }

  if (!response.ok) {
    var err = new Error(data.error || "Request failed with status " + response.status);
    err.status = response.status;
    throw err;
  }

  return data;
}

// Resolve image URL (uploaded file on backend vs local SVG placeholder)
function getItemImageUrl(imagePath, category) {
  if (imagePath) {
    return API_BASE_URL + imagePath;
  }
  if (category === "Electronics") return "assets/placeholder-electronics.svg";
  if (category === "Books" || category === "Stationery") return "assets/placeholder-books.svg";
  if (category === "ID Cards") return "assets/placeholder-idcard.svg";
  if (category === "Bags") return "assets/placeholder-bag.svg";
  return "assets/placeholder-general.svg";
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  if (text === null || text === undefined) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Status badge helper
function getStatusBadgeClass(status) {
  if (status === "Lost") return "badge-lost";
  if (status === "Found" || status === "Available") return "badge-available";
  if (status === "Claimed" || status === "Contacted") return "badge-contacted";
  if (status === "Ready for Collection") return "badge-ready";
  if (status === "Returned") return "badge-returned";
  if (status === "Pending") return "badge-pending";
  if (status === "Approved" || status === "Accepted") return "badge-accepted";
  if (status === "Completed") return "badge-completed";
  if (status === "Rejected" || status === "Declined") return "badge-declined";
  return "badge-found";
}

// Check active login session for protected pages
async function requireLogin() {
  try {
    var data = await apiRequest("/api/auth/me", { method: "GET" });
    var adminNavSlot = document.getElementById("adminNavSlot");
    if (adminNavSlot && data.user.role === "admin") {
      adminNavSlot.classList.remove("hidden");
    }
    return data.user;
  } catch (error) {
    window.location.href = "index.html";
    return null;
  }
}

// Toast Notification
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
  }, 3400);
}

// Confirmation Dialog before deleting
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

// Theme toggle persistence (UI preference only)
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  var btn = document.getElementById("themeToggleBtn");
  if (btn) {
    btn.setAttribute("aria-checked", theme === "dark" ? "true" : "false");
  }
}

function switchThemeWithAnimation(nextTheme, triggerEl) {
  var prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function commitTheme() {
    localStorage.setItem("khojsetu_theme", nextTheme);
    applyTheme(nextTheme);
  }

  if (document.startViewTransition && !prefersReduced && triggerEl) {
    var rect = triggerEl.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    var transition = document.startViewTransition(commitTheme);
    transition.ready.then(function () {
      document.documentElement.animate(
        {
          clipPath: [
            "circle(0px at " + x + "px " + y + "px)",
            "circle(" + endRadius + "px at " + x + "px " + y + "px)"
          ]
        },
        {
          duration: 550,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)"
        }
      );
    });
    return;
  }

  document.documentElement.classList.add("theme-transitioning");
  commitTheme();
  setTimeout(function () {
    document.documentElement.classList.remove("theme-transitioning");
  }, 450);
}

// Load Dashboard Stats & Recent Items
async function initDashboardPage() {
  var welcomeEl = document.getElementById("welcomeStudentName");
  if (!welcomeEl) return;

  var user = await requireLogin();
  if (!user) return;

  welcomeEl.textContent = "Welcome, " + user.name + "!";
  document.getElementById("welcomeStudentId").textContent =
    "Student ID: " + user.student_id + " (" + user.role.toUpperCase() + ")";

  try {
    var data = await apiRequest("/api/dashboard/stats", { method: "GET" });
    document.getElementById("statTotal").textContent = data.stats.totalItems;
    document.getElementById("statLost").textContent = data.stats.lostItems;
    document.getElementById("statFound").textContent = data.stats.foundItems;
    document.getElementById("statReturned").textContent = data.stats.returnedItems;

    var grid = document.getElementById("recentItemsGrid");
    grid.innerHTML = "";

    if (!data.recentItems || data.recentItems.length === 0) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1;">' +
          '<div class="empty-state-icon">📦</div>' +
          '<h3>No items reported yet</h3>' +
          '<p>Be the first to report a lost or found item on campus.</p>' +
        '</div>';
      return;
    }

    for (var i = 0; i < data.recentItems.length; i++) {
      var item = data.recentItems[i];
      var card = document.createElement("article");
      card.className = "item-card";
      card.innerHTML =
        '<img src="' + getItemImageUrl(item.image_path, item.category) + '" alt="' + escapeHtml(item.item_name) + '" class="item-card-img">' +
        '<div class="item-card-body">' +
          '<div class="item-card-top">' +
            '<h3 class="item-title">' + escapeHtml(item.item_name) + '</h3>' +
            '<span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + '</span>' +
          '</div>' +
          '<div class="item-meta">' +
            '<span><strong>Category:</strong> ' + escapeHtml(item.category) + '</span>' +
            '<span><strong>Location:</strong> ' + escapeHtml(item.location) + '</span>' +
            '<span><strong>Date:</strong> ' + escapeHtml(item.item_date) + '</span>' +
          '</div>' +
          '<p class="item-desc">' + escapeHtml(item.description.slice(0, 85)) + (item.description.length > 85 ? "..." : "") + '</p>' +
          '<div class="item-card-actions">' +
            '<a href="' + (item.type === "lost" ? "lost.html" : "found.html") + '" class="btn btn-outline btn-sm">View in ' + (item.type === "lost" ? "Lost" : "Found") + ' Items</a>' +
          '</div>' +
        '</div>';
      grid.appendChild(card);
    }
  } catch (error) {
    showToast(error.message, "error");
  }

  loadIncomingFinderRequests();
}

// Load "Requests for My Found Items" on dashboard.html
async function loadIncomingFinderRequests() {
  var listEl = document.getElementById("incomingRequestsList");
  if (!listEl) return;

  try {
    var data = await apiRequest("/api/claims/incoming", { method: "GET" });
    var requests = data.requests || [];
    listEl.innerHTML = "";

    if (requests.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon">📬</div>' +
          '<h3>No incoming requests</h3>' +
          '<p>When another student contacts you about a found item you reported, their request will appear here.</p>' +
        '</div>';
      return;
    }

    for (var i = 0; i < requests.length; i++) {
      var r = requests[i];
      var row = document.createElement("div");
      row.className = "report-row";

      var phoneLine = r.claimant_phone
        ? '<span><strong>Claimant Phone:</strong> ' + escapeHtml(r.claimant_phone) + '</span>'
        : "";

      var actionsHtml = "";
      if (r.status === "Pending Verification" || r.status === "Pending") {
        actionsHtml =
          '<button type="button" class="btn btn-primary btn-sm finder-action-btn" data-id="' + r.id + '" data-status="Accepted">Accept</button>' +
          '<button type="button" class="btn btn-danger btn-sm finder-action-btn" data-id="' + r.id + '" data-status="Rejected">Reject</button>';
      } else if (r.status === "Accepted") {
        actionsHtml =
          '<button type="button" class="btn btn-primary btn-sm finder-action-btn" data-id="' + r.id + '" data-status="Ready for Collection">Ready for Collection</button>' +
          '<button type="button" class="btn btn-outline btn-sm finder-action-btn" data-id="' + r.id + '" data-status="Returned">Mark Returned</button>';
      } else if (r.status === "Ready for Collection") {
        actionsHtml =
          '<button type="button" class="btn btn-primary btn-sm finder-action-btn" data-id="' + r.id + '" data-status="Returned">Mark Returned</button>';
      }

      row.innerHTML =
        '<div class="report-row-info" style="flex: 1;">' +
          '<h3>' + escapeHtml(r.item_name) + '</h3>' +
          '<div class="report-row-meta">' +
            '<span><strong>Claimant:</strong> ' + escapeHtml(r.claimant_name) + ' (' + escapeHtml(r.claimant_student_id) + ')</span>' +
            phoneLine +
            '<span><strong>Status:</strong> <span class="badge ' + getStatusBadgeClass(r.status) + '">' + escapeHtml(r.status) + '</span></span>' +
          '</div>' +
          '<p style="margin-top: 0.45rem; font-size: 0.9rem; color: var(--text-secondary);">' +
            '<strong>Ownership Proof:</strong> ' + escapeHtml(r.ownership_details) +
          '</p>' +
        '</div>' +
        '<div class="report-row-actions">' +
          actionsHtml +
        '</div>';

      listEl.appendChild(row);
    }

    var btns = document.querySelectorAll(".finder-action-btn");
    for (var j = 0; j < btns.length; j++) {
      btns[j].addEventListener("click", async function () {
        var reqId = this.getAttribute("data-id");
        var nextStatus = this.getAttribute("data-status");
        var reply = window.prompt("Optional message for the student (e.g. collection time/place):", "");
        if (reply === null) return;

        try {
          var res = await apiRequest("/api/claims/" + reqId + "/respond", {
            method: "PATCH",
            body: JSON.stringify({ status: nextStatus, finder_response: reply })
          });
          showToast(res.message, "success");
          initDashboardPage();
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    }
  } catch (error) {
    listEl.innerHTML = "";
    showToast(error.message, "error");
  }
}

// Help page FAQ accordion
async function initHelpPage() {
  var faqList = document.querySelector(".faq-list");
  if (!faqList) return;

  await requireLogin();

  var buttons = document.querySelectorAll(".faq-question");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function () {
      var parent = this.parentElement;
      parent.classList.toggle("open");
      var icon = this.querySelector(".faq-icon");
      if (icon) {
        icon.textContent = parent.classList.contains("open") ? "−" : "+";
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", function () {
  var savedTheme = localStorage.getItem("khojsetu_theme") || "light";
  applyTheme(savedTheme);

  var themeBtn = document.getElementById("themeToggleBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var nextTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      switchThemeWithAnimation(nextTheme, themeBtn);
    });
  }

  var hamburgerBtn = document.getElementById("hamburgerBtn");
  var navLinks = document.getElementById("navLinks");
  if (hamburgerBtn && navLinks) {
    hamburgerBtn.addEventListener("click", function () {
      navLinks.classList.toggle("open");
    });
  }

  var logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async function () {
      try {
        await apiRequest("/api/auth/logout", { method: "POST" });
      } catch (e) {
        // Redirect even if session already expired
      }
      window.location.href = "index.html";
    });
  }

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
  initHelpPage();

  // Poll unread notifications every 15 seconds on authenticated pages
  if (document.getElementById("notifUnreadBadge")) {
    refreshNotifBadge();
    setInterval(refreshNotifBadge, 15000);
  }
});

function updateNotifBadge(count) {
  var badge = document.getElementById("notifUnreadBadge");
  if (!badge) return;
  if (count > 0) {
    badge.textContent = count > 99 ? "99+" : String(count);
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

async function refreshNotifBadge() {
  try {
    var data = await apiRequest("/api/notifications", { method: "GET" });
    updateNotifBadge(data.unreadCount || 0);
  } catch (e) {
    // Ignore when not logged in
  }
}

// ============================================================================
// frontend/js/notifications.js - Dedicated Notifications Page
// ============================================================================

async function loadNotificationsPage() {
  var listEl = document.getElementById("notificationsList");
  if (!listEl) return;

  try {
    var data = await apiRequest("/api/notifications", { method: "GET" });
    var items = data.notifications || [];
    updateNotifBadge(data.unreadCount || 0);
    listEl.innerHTML = "";

    if (items.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon">🔔</div>' +
          '<h3>No notifications yet</h3>' +
          '<p>You will be notified here when someone requests your found item or responds to your request.</p>' +
        '</div>';
      return;
    }

    for (var i = 0; i < items.length; i++) {
      var n = items[i];
      var card = document.createElement("div");
      card.className = "report-row notif-card" + (n.is_read ? "" : " unread");

      var dateStr = n.created_at ? n.created_at.slice(0, 16).replace("T", " ") : "";
      var targetUrl = n.type === "request_submitted" ? "dashboard.html" : "my-claims.html";

      card.innerHTML =
        '<div class="report-row-info" style="flex: 1;">' +
          '<h3>' + escapeHtml(n.title) + (n.is_read ? "" : ' <span class="badge badge-contacted">New</span>') + '</h3>' +
          '<div class="report-row-meta">' +
            '<span><strong>Item:</strong> ' + escapeHtml(n.item_name) + '</span>' +
            '<span><strong>From:</strong> ' + escapeHtml(n.sender_name) + '</span>' +
            '<span><strong>Time:</strong> ' + escapeHtml(dateStr) + '</span>' +
            (n.claim_status ? '<span><strong>Status:</strong> <span class="badge ' + getStatusBadgeClass(n.claim_status) + '">' + escapeHtml(n.claim_status) + '</span></span>' : "") +
          '</div>' +
          '<p style="margin-top: 0.45rem; font-size: 0.92rem; color: var(--text-primary);">' + escapeHtml(n.message) + '</p>' +
          (n.ownership_details ? '<p style="margin-top: 0.3rem; font-size: 0.85rem; color: var(--text-secondary);"><strong>Details:</strong> ' + escapeHtml(n.ownership_details) + '</p>' : "") +
        '</div>' +
        '<div class="report-row-actions">' +
          '<button type="button" class="btn btn-primary btn-sm open-notif-btn" data-id="' + n.id + '" data-url="' + targetUrl + '">Open</button>' +
        '</div>';

      listEl.appendChild(card);
    }

    var openBtns = document.querySelectorAll(".open-notif-btn");
    for (var j = 0; j < openBtns.length; j++) {
      openBtns[j].addEventListener("click", async function () {
        var id = this.getAttribute("data-id");
        var url = this.getAttribute("data-url");
        try {
          await apiRequest("/api/notifications/" + id + "/read", { method: "PATCH" });
        } catch (e) {}
        window.location.href = url;
      });
    }
  } catch (error) {
    listEl.innerHTML = "";
    showToast(error.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", async function () {
  var listEl = document.getElementById("notificationsList");
  if (!listEl) return;

  var user = await requireLogin();
  if (!user) return;

  loadNotificationsPage();

  var markAllBtn = document.getElementById("markAllReadBtn");
  if (markAllBtn) {
    markAllBtn.addEventListener("click", async function () {
      try {
        await apiRequest("/api/notifications/read-all", { method: "PATCH" });
        showToast("All notifications marked as read.", "success");
        loadNotificationsPage();
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  }
});

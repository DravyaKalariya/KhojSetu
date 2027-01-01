// ============================================================================
// frontend/js/claims.js - My Item Requests (Direct Student-to-Student)
// ============================================================================

async function loadMyItemRequests() {
  var listEl = document.getElementById("myClaimsList");
  if (!listEl) return;

  try {
    var data = await apiRequest("/api/claims/my-claims", { method: "GET" });
    var claims = data.claims || [];
    listEl.innerHTML = "";

    if (claims.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon">📋</div>' +
          '<h3>No item requests yet</h3>' +
          '<p>When you click "Contact Finder" on a found item, your request will appear here.</p>' +
          '<div style="margin-top: 1rem;"><a href="found.html" class="btn btn-primary btn-sm">Browse Found Items</a></div>' +
        '</div>';
      return;
    }

    for (var i = 0; i < claims.length; i++) {
      var claim = claims[i];
      var row = document.createElement("div");
      row.className = "report-row";

      var responseText = claim.finder_response
        ? escapeHtml(claim.finder_response)
        : "Waiting for finder response.";

      var phoneInfo = claim.finder_phone
        ? '<span><strong>Finder Phone:</strong> ' + escapeHtml(claim.finder_phone) + '</span>'
        : "";

      var cancelBtn =
        claim.status === "Pending" || claim.status === "Accepted"
          ? '<button type="button" class="btn btn-danger btn-sm cancel-request-btn" data-id="' + claim.id + '">Cancel Request</button>'
          : "";

      row.innerHTML =
        '<div class="report-row-info" style="flex: 1;">' +
          '<h3>' + escapeHtml(claim.item_name) + '</h3>' +
          '<div class="report-row-meta">' +
            '<span><strong>Finder:</strong> ' + escapeHtml(claim.finder_name) + '</span>' +
            phoneInfo +
            '<span><strong>Submitted:</strong> ' + escapeHtml(claim.submitted_date) + '</span>' +
            '<span><strong>Request Status:</strong> <span class="badge ' + getStatusBadgeClass(claim.status) + '">' + escapeHtml(claim.status) + '</span></span>' +
            '<span><strong>Item Status:</strong> <span class="badge ' + getStatusBadgeClass(claim.item_status) + '">' + escapeHtml(claim.item_status) + '</span></span>' +
          '</div>' +
          '<p style="margin-top: 0.5rem; font-size: 0.9rem; color: var(--text-secondary);">' +
            '<strong>Finder Response:</strong> ' + responseText +
          '</p>' +
        '</div>' +
        '<div class="report-row-actions">' +
          cancelBtn +
        '</div>';

      listEl.appendChild(row);
    }

    var cancelBtns = document.querySelectorAll(".cancel-request-btn");
    for (var j = 0; j < cancelBtns.length; j++) {
      cancelBtns[j].addEventListener("click", function () {
        var idToCancel = this.getAttribute("data-id");
        showConfirmDialog("Cancel this item request?", async function () {
          try {
            await apiRequest("/api/claims/" + idToCancel, { method: "DELETE" });
            showToast("Item request cancelled.", "success");
            loadMyItemRequests();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
      });
    }
  } catch (error) {
    listEl.innerHTML = "";
    showToast(error.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", async function () {
  var listEl = document.getElementById("myClaimsList");
  if (!listEl) return;

  var user = await requireLogin();
  if (!user) return;

  loadMyItemRequests();
});

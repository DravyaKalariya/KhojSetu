// ============================================================================
// frontend/js/claims.js - Student's Ownership Claims Page (my-claims.html)
// ============================================================================

document.addEventListener("DOMContentLoaded", async function () {
  var listEl = document.getElementById("myClaimsList");
  if (!listEl) return;

  var user = await requireLogin();
  if (!user) return;

  try {
    var data = await apiRequest("/api/claims/my-claims", { method: "GET" });
    var claims = data.claims || [];
    listEl.innerHTML = "";

    if (claims.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon">📋</div>' +
          '<h3>No claims submitted yet</h3>' +
          '<p>If you spot your lost belonging on the Found Items page, click Claim Item to submit proof.</p>' +
          '<div style="margin-top: 1rem;"><a href="found.html" class="btn btn-primary btn-sm">Browse Found Items</a></div>' +
        '</div>';
      return;
    }

    for (var i = 0; i < claims.length; i++) {
      var claim = claims[i];
      var row = document.createElement("div");
      row.className = "report-row";

      var responseText = claim.admin_response
        ? escapeHtml(claim.admin_response)
        : "Waiting for administrator review.";

      row.innerHTML =
        '<div class="report-row-info" style="flex: 1;">' +
          '<h3>' + escapeHtml(claim.item_name) + '</h3>' +
          '<div class="report-row-meta">' +
            '<span><strong>Claim ID:</strong> #' + claim.id + '</span>' +
            '<span><strong>Submitted:</strong> ' + escapeHtml(claim.submitted_date) + '</span>' +
            '<span><strong>Status:</strong> <span class="badge ' + getStatusBadgeClass(claim.status) + '">' + escapeHtml(claim.status) + '</span></span>' +
          '</div>' +
          '<p style="margin-top: 0.5rem; font-size: 0.9rem; color: var(--text-secondary);">' +
            '<strong>Admin Response:</strong> ' + responseText +
          '</p>' +
        '</div>';

      listEl.appendChild(row);
    }
  } catch (error) {
    listEl.innerHTML = "";
    showToast(error.message, "error");
  }
});

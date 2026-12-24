// ============================================================================
// frontend/js/admin.js - Protected Administrator Dashboard Logic
// ============================================================================

var activeReviewClaimId = null;

async function loadAdminDashboard() {
  var user = await requireLogin();
  if (!user) return;

  if (user.role !== "admin") {
    showToast("Access denied. Administrator privileges required.", "error");
    setTimeout(function () {
      window.location.href = "dashboard.html";
    }, 800);
    return;
  }

  try {
    var [studentsData, itemsData, claimsData] = await Promise.all([
      apiRequest("/api/admin/students", { method: "GET" }),
      apiRequest("/api/admin/items", { method: "GET" }),
      apiRequest("/api/admin/claims", { method: "GET" })
    ]);

    var students = studentsData.students || [];
    var items = itemsData.items || [];
    var claims = claimsData.claims || [];

    var pendingClaimsCount = 0;
    for (var i = 0; i < claims.length; i++) {
      if (claims[i].status === "Pending") pendingClaimsCount++;
    }

    var returnedCount = 0;
    for (var j = 0; j < items.length; j++) {
      if (items[j].status === "Returned") returnedCount++;
    }

    document.getElementById("adminStatStudents").textContent = students.length;
    document.getElementById("adminStatItems").textContent = items.length;
    document.getElementById("adminStatPendingClaims").textContent = pendingClaimsCount;
    document.getElementById("adminStatReturned").textContent = returnedCount;

    renderAdminClaims(claims);
    renderAdminItems(items);
    renderAdminStudents(students);
  } catch (error) {
    showToast(error.message, "error");
  }
}

function renderAdminClaims(claims) {
  var tbody = document.getElementById("adminClaimsBody");
  if (!tbody) return;

  if (claims.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6">No ownership claims submitted yet.</td></tr>';
    return;
  }

  tbody.innerHTML = "";
  for (var i = 0; i < claims.length; i++) {
    var c = claims[i];
    var tr = document.createElement("tr");
    tr.innerHTML =
      "<td>#" + c.id + "</td>" +
      "<td>" + escapeHtml(c.item_name) + " (#" + c.item_id + ")</td>" +
      "<td>" + escapeHtml(c.claimant_name) + "<br><small>" + escapeHtml(c.claimant_student_id) + " &bull; " + escapeHtml(c.claimant_phone) + "</small></td>" +
      "<td>" + escapeHtml(c.ownership_details) + "</td>" +
      '<td><span class="badge ' + getStatusBadgeClass(c.status) + '">' + escapeHtml(c.status) + "</span></td>" +
      '<td><button type="button" class="btn btn-primary btn-sm review-claim-btn" data-id="' + c.id + '" data-item="' + escapeHtml(c.item_name) + '" data-status="' + escapeHtml(c.status) + '" data-response="' + escapeHtml(c.admin_response || "") + '">Review</button></td>';
    tbody.appendChild(tr);
  }

  var reviewBtns = document.querySelectorAll(".review-claim-btn");
  for (var j = 0; j < reviewBtns.length; j++) {
    reviewBtns[j].addEventListener("click", function () {
      activeReviewClaimId = this.getAttribute("data-id");
      document.getElementById("reviewClaimTitle").textContent =
        "Review Claim #" + activeReviewClaimId + " (" + this.getAttribute("data-item") + ")";
      document.getElementById("reviewDecision").value = this.getAttribute("data-status");
      document.getElementById("reviewResponse").value = this.getAttribute("data-response");
      document.getElementById("reviewClaimModal").classList.remove("hidden");
    });
  }
}

function renderAdminItems(items) {
  var tbody = document.getElementById("adminItemsBody");
  if (!tbody) return;

  if (items.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7">No items reported yet.</td></tr>';
    return;
  }

  tbody.innerHTML = "";
  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var tr = document.createElement("tr");

    var returnBtn = item.status !== "Returned"
      ? '<button type="button" class="btn btn-outline btn-sm admin-return-btn" data-id="' + item.id + '">Mark Returned</button> '
      : "";

    tr.innerHTML =
      "<td>#" + item.id + "</td>" +
      "<td>" + escapeHtml(item.item_name) + "</td>" +
      "<td>" + escapeHtml(item.type.toUpperCase()) + "</td>" +
      "<td>" + escapeHtml(item.location) + "</td>" +
      "<td>" + escapeHtml(item.reporter_name) + " (" + escapeHtml(item.reporter_student_id) + ")</td>" +
      '<td><span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + "</span></td>" +
      '<td>' + returnBtn + '<button type="button" class="btn btn-danger btn-sm admin-delete-btn" data-id="' + item.id + '">Remove</button></td>';
    tbody.appendChild(tr);
  }

  var returnBtns = document.querySelectorAll(".admin-return-btn");
  for (var j = 0; j < returnBtns.length; j++) {
    returnBtns[j].addEventListener("click", async function () {
      var id = this.getAttribute("data-id");
      try {
        await apiRequest("/api/items/" + id + "/status", {
          method: "PATCH",
          body: JSON.stringify({ status: "Returned" })
        });
        showToast("Item #" + id + " marked as Returned.", "success");
        loadAdminDashboard();
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  }

  var deleteBtns = document.querySelectorAll(".admin-delete-btn");
  for (var k = 0; k < deleteBtns.length; k++) {
    deleteBtns[k].addEventListener("click", function () {
      var id = this.getAttribute("data-id");
      showConfirmDialog("Remove report #" + id + " permanently?", async function () {
        try {
          await apiRequest("/api/admin/items/" + id, { method: "DELETE" });
          showToast("Report #" + id + " removed.", "success");
          loadAdminDashboard();
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    });
  }
}

function renderAdminStudents(students) {
  var tbody = document.getElementById("adminStudentsBody");
  if (!tbody) return;

  if (students.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6">No registered students yet.</td></tr>';
    return;
  }

  tbody.innerHTML = "";
  for (var i = 0; i < students.length; i++) {
    var s = students[i];
    var tr = document.createElement("tr");
    tr.innerHTML =
      "<td>#" + s.id + "</td>" +
      "<td>" + escapeHtml(s.name) + "</td>" +
      "<td>" + escapeHtml(s.student_id) + "</td>" +
      "<td>" + escapeHtml(s.email) + "</td>" +
      "<td>" + escapeHtml(s.phone) + "</td>" +
      '<td><span class="badge ' + (s.role === "admin" ? "badge-approved" : "badge-returned") + '">' + escapeHtml(s.role) + "</span></td>";
    tbody.appendChild(tr);
  }
}

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("adminClaimsBody")) return;

  loadAdminDashboard();

  // Tab switching
  var tabBtns = document.querySelectorAll(".tab-btn");
  for (var i = 0; i < tabBtns.length; i++) {
    tabBtns[i].addEventListener("click", function () {
      var targetId = this.getAttribute("data-tab");

      for (var j = 0; j < tabBtns.length; j++) {
        tabBtns[j].classList.remove("active");
      }
      this.classList.add("active");

      var panels = document.querySelectorAll(".admin-tab-panel");
      for (var k = 0; k < panels.length; k++) {
        panels[k].classList.add("hidden");
      }
      document.getElementById(targetId).classList.remove("hidden");
    });
  }

  document.getElementById("closeReviewModal").addEventListener("click", function () {
    document.getElementById("reviewClaimModal").classList.add("hidden");
  });

  document.getElementById("reviewClaimForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    var decision = document.getElementById("reviewDecision").value;
    var responseText = document.getElementById("reviewResponse").value.trim();

    if (!responseText) {
      showToast("Please enter an administrator response.", "error");
      return;
    }

    try {
      var res = await apiRequest("/api/admin/claims/" + activeReviewClaimId, {
        method: "PATCH",
        body: JSON.stringify({
          status: decision,
          admin_response: responseText
        })
      });
      document.getElementById("reviewClaimModal").classList.add("hidden");
      showToast(res.message, "success");
      loadAdminDashboard();
    } catch (error) {
      showToast(error.message, "error");
    }
  });
});

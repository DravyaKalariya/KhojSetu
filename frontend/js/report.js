// ============================================================================
// frontend/js/report.js - Report Item Form (Multer upload) & My Reports Page
// ============================================================================

var selectedReportType = "lost";
var editingItemId = null;

function setReportType(type) {
  selectedReportType = type;

  var lostBtn = document.getElementById("selectLostBtn");
  var foundBtn = document.getElementById("selectFoundBtn");
  var heading = document.getElementById("reportFormHeading");
  var collectionGroup = document.getElementById("collectionLocationGroup");

  if (!lostBtn || !foundBtn) return;

  if (type === "found") {
    foundBtn.classList.add("active");
    lostBtn.classList.remove("active");
    heading.textContent = editingItemId ? "Edit Found Item Report" : "Report a Found Item";
    collectionGroup.classList.remove("hidden");
  } else {
    lostBtn.classList.add("active");
    foundBtn.classList.remove("active");
    heading.textContent = editingItemId ? "Edit Lost Item Report" : "Report a Lost Item";
    collectionGroup.classList.add("hidden");
  }
}

async function initReportFormPage() {
  var form = document.getElementById("reportForm");
  if (!form) return;

  var user = await requireLogin();
  if (!user) return;

  // Populate category dropdown
  var categorySelect = document.getElementById("itemCategory");
  categorySelect.innerHTML = '<option value="">-- Select Category --</option>';
  for (var i = 0; i < ITEM_CATEGORIES.length; i++) {
    var opt = document.createElement("option");
    opt.value = ITEM_CATEGORIES[i];
    opt.textContent = ITEM_CATEGORIES[i];
    categorySelect.appendChild(opt);
  }

  // Auto-fill student details from logged-in account
  document.getElementById("reporterName").value = user.name;
  document.getElementById("reporterId").value = user.student_id;
  document.getElementById("reporterContact").value = user.phone;
  document.getElementById("itemDate").value = new Date().toISOString().slice(0, 10);

  var params = new URLSearchParams(window.location.search);
  var urlType = params.get("type");
  var editId = params.get("edit");

  if (editId) {
    try {
      var data = await apiRequest("/api/items/" + encodeURIComponent(editId), { method: "GET" });
      var item = data.item;
      editingItemId = item.id;
      setReportType(item.type);

      document.getElementById("itemName").value = item.item_name;
      document.getElementById("itemCategory").value = item.category;
      document.getElementById("itemLocation").value = item.location;
      document.getElementById("itemDate").value = item.item_date;
      document.getElementById("itemDescription").value = item.description;
      document.getElementById("collectionLocation").value = item.collection_location || "";
      var showPhoneEl = document.getElementById("showPhoneCheckbox");
      if (showPhoneEl) showPhoneEl.checked = Boolean(item.show_phone);

      if (item.image_path) {
        document.getElementById("imagePreview").src = getItemImageUrl(item.image_path, item.category);
        document.getElementById("imagePreviewBox").classList.remove("hidden");
      }
      document.getElementById("submitReportBtn").textContent = "Update Report";
    } catch (error) {
      showToast(error.message, "error");
    }
  } else if (urlType === "found") {
    setReportType("found");
  } else {
    setReportType("lost");
  }

  document.getElementById("selectLostBtn").addEventListener("click", function () {
    setReportType("lost");
  });
  document.getElementById("selectFoundBtn").addEventListener("click", function () {
    setReportType("found");
  });

  // Image preview & size validation
  var imageInput = document.getElementById("itemImageInput");
  imageInput.addEventListener("change", function () {
    var file = this.files[0];
    if (!file) {
      document.getElementById("imagePreviewBox").classList.add("hidden");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast("Image must be smaller than 2 MB.", "error");
      this.value = "";
      document.getElementById("imagePreviewBox").classList.add("hidden");
      return;
    }

    var reader = new FileReader();
    reader.onload = function (e) {
      document.getElementById("imagePreview").src = e.target.result;
      document.getElementById("imagePreviewBox").classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  form.addEventListener("reset", function () {
    document.getElementById("imagePreviewBox").classList.add("hidden");
    setTimeout(function () {
      document.getElementById("reporterName").value = user.name;
      document.getElementById("reporterId").value = user.student_id;
      document.getElementById("reporterContact").value = user.phone;
      document.getElementById("itemDate").value = new Date().toISOString().slice(0, 10);
    }, 10);
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    var itemName = document.getElementById("itemName").value.trim();
    var category = document.getElementById("itemCategory").value;
    var location = document.getElementById("itemLocation").value.trim();
    var itemDate = document.getElementById("itemDate").value;
    var description = document.getElementById("itemDescription").value.trim();
    var collectionLocation = document.getElementById("collectionLocation").value.trim();

    if (!itemName || !category || !location || !itemDate || !description) {
      showToast("Please fill in all required fields.", "error");
      return;
    }

    if (selectedReportType === "found" && !collectionLocation) {
      showToast("Please enter a collection location for the found item.", "error");
      return;
    }

    var formData = new FormData();
    formData.append("item_name", itemName);
    formData.append("type", selectedReportType);
    formData.append("category", category);
    formData.append("location", location);
    formData.append("item_date", itemDate);
    formData.append("description", description);
    if (selectedReportType === "found") {
      formData.append("collection_location", collectionLocation);
      var showPhoneEl = document.getElementById("showPhoneCheckbox");
      formData.append("show_phone", showPhoneEl && showPhoneEl.checked ? "true" : "false");
    }

    if (imageInput.files[0]) {
      formData.append("image", imageInput.files[0]);
    }

    var submitBtn = document.getElementById("submitReportBtn");
    submitBtn.disabled = true;
    submitBtn.textContent = editingItemId ? "Updating..." : "Submitting...";

    try {
      if (editingItemId) {
        await apiRequest("/api/items/" + editingItemId, {
          method: "PUT",
          body: formData
        });
        showToast("Report #" + editingItemId + " updated!", "success");
        setTimeout(function () {
          window.location.href = "my-reports.html";
        }, 650);
      } else {
        var res = await apiRequest("/api/items", {
          method: "POST",
          body: formData
        });
        showToast("Report submitted! Report ID: #" + res.reportId, "success");
        setTimeout(function () {
          window.location.href = selectedReportType === "found" ? "found.html" : "lost.html";
        }, 750);
      }
    } catch (error) {
      showToast(error.message, "error");
      submitBtn.disabled = false;
      submitBtn.textContent = editingItemId ? "Update Report" : "Submit Report";
    }
  });
}

async function loadMyReports() {
  var listEl = document.getElementById("myReportsList");
  if (!listEl) return;

  var user = await requireLogin();
  if (!user) return;

  try {
    var data = await apiRequest("/api/items/my-reports", { method: "GET" });
    var items = data.items || [];
    listEl.innerHTML = "";

    if (items.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon">📝</div>' +
          '<h3>No reports submitted yet</h3>' +
          '<p>Reports you submit will appear here for easy editing or tracking.</p>' +
          '<div style="margin-top: 1rem;"><a href="report.html" class="btn btn-primary btn-sm">Report an Item</a></div>' +
        '</div>';
      return;
    }

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var row = document.createElement("div");
      row.className = "report-row";

      var markReturnedBtn = "";
      if (item.status !== "Returned") {
        markReturnedBtn =
          '<button type="button" class="btn btn-primary btn-sm mark-returned-btn" data-id="' + item.id + '">Mark as Returned</button>';
      }

      row.innerHTML =
        '<div class="report-row-info">' +
          '<h3>' + escapeHtml(item.item_name) + '</h3>' +
          '<div class="report-row-meta">' +
            '<span><strong>Report ID:</strong> #' + item.id + '</span>' +
            '<span><strong>Type:</strong> ' + (item.type === "lost" ? "Lost Item" : "Found Item") + '</span>' +
            '<span><strong>Date:</strong> ' + escapeHtml(item.item_date) + '</span>' +
            '<span><strong>Status:</strong> <span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + '</span></span>' +
          '</div>' +
        '</div>' +
        '<div class="report-row-actions">' +
          '<a href="report.html?edit=' + item.id + '" class="btn btn-outline btn-sm">Edit</a>' +
          markReturnedBtn +
          '<button type="button" class="btn btn-danger btn-sm delete-report-btn" data-id="' + item.id + '">Delete</button>' +
        '</div>';

      listEl.appendChild(row);
    }

    var deleteButtons = document.querySelectorAll(".delete-report-btn");
    for (var j = 0; j < deleteButtons.length; j++) {
      deleteButtons[j].addEventListener("click", function () {
        var idToDelete = this.getAttribute("data-id");
        showConfirmDialog("Are you sure you want to delete Report #" + idToDelete + "?", async function () {
          try {
            await apiRequest("/api/items/" + idToDelete, { method: "DELETE" });
            showToast("Report #" + idToDelete + " deleted.", "success");
            loadMyReports();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
      });
    }

    var returnButtons = document.querySelectorAll(".mark-returned-btn");
    for (var k = 0; k < returnButtons.length; k++) {
      returnButtons[k].addEventListener("click", async function () {
        var idToReturn = this.getAttribute("data-id");
        try {
          await apiRequest("/api/items/" + idToReturn + "/status", {
            method: "PATCH",
            body: JSON.stringify({ status: "Returned" })
          });
          showToast("Report #" + idToReturn + " marked as Returned!", "success");
          loadMyReports();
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

document.addEventListener("DOMContentLoaded", function () {
  initReportFormPage();
  loadMyReports();
});

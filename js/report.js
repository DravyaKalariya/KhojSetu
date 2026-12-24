/* ==========================================================================
   report.js - Add, Edit, Delete & Manage Student Reports
               for report.html and my-reports.html
   ========================================================================== */

var selectedReportType = "lost";
var uploadedImageData = "";
var editingItemId = null;

// Switch between Report Lost Item and Report Found Item
function setReportType(type) {
  selectedReportType = type;

  var lostBtn = document.getElementById("selectLostBtn");
  var foundBtn = document.getElementById("selectFoundBtn");
  var formHeading = document.getElementById("reportFormHeading");
  var collectionGroup = document.getElementById("collectionLocationGroup");

  if (!lostBtn || !foundBtn) return;

  if (type === "found") {
    foundBtn.classList.add("active");
    lostBtn.classList.remove("active");
    formHeading.textContent = editingItemId ? "Edit Found Item Report" : "Report a Found Item";
    collectionGroup.classList.remove("hidden");
  } else {
    lostBtn.classList.add("active");
    foundBtn.classList.remove("active");
    formHeading.textContent = editingItemId ? "Edit Lost Item Report" : "Report a Lost Item";
    collectionGroup.classList.add("hidden");
  }
}

// Initialize Report Item Form (report.html)
function initReportFormPage() {
  var reportForm = document.getElementById("reportForm");
  if (!reportForm) return;

  var user = requireAuth();
  if (!user) return;

  // Populate category dropdown
  var categorySelect = document.getElementById("itemCategory");
  categorySelect.innerHTML = '<option value="">-- Select Category --</option>';
  for (var i = 0; i < ITEM_CATEGORIES.length; i++) {
    var option = document.createElement("option");
    option.value = ITEM_CATEGORIES[i];
    option.textContent = ITEM_CATEGORIES[i];
    categorySelect.appendChild(option);
  }

  // Pre-fill student name & ID from logged-in demo account
  document.getElementById("reporterName").value = user.name;
  document.getElementById("reporterId").value = user.studentId;
  document.getElementById("itemDate").value = new Date().toISOString().slice(0, 10);

  // Check URL query parameters (?type=found or ?edit=KS-1001)
  var params = new URLSearchParams(window.location.search);
  var urlType = params.get("type");
  var editId = params.get("edit");

  if (editId) {
    var existingItem = getItemById(editId);
    if (existingItem && existingItem.studentId.toUpperCase() === user.studentId.toUpperCase()) {
      editingItemId = existingItem.id;
      setReportType(existingItem.type);
      document.getElementById("itemName").value = existingItem.name;
      document.getElementById("itemCategory").value = existingItem.category;
      document.getElementById("itemLocation").value = existingItem.location;
      document.getElementById("itemDate").value = existingItem.date;
      document.getElementById("reporterName").value = existingItem.studentName;
      document.getElementById("reporterId").value = existingItem.studentId;
      document.getElementById("reporterContact").value = existingItem.contact;
      document.getElementById("itemDescription").value = existingItem.description;
      document.getElementById("collectionLocation").value = existingItem.collectionLocation || "";
      uploadedImageData = existingItem.image || "";

      if (uploadedImageData) {
        document.getElementById("imagePreview").src = uploadedImageData;
        document.getElementById("imagePreviewBox").classList.remove("hidden");
      }

      document.getElementById("submitReportBtn").textContent = "Update Report";
    }
  } else if (urlType === "found") {
    setReportType("found");
  } else {
    setReportType("lost");
  }

  // Toggle buttons
  document.getElementById("selectLostBtn").addEventListener("click", function () {
    setReportType("lost");
  });
  document.getElementById("selectFoundBtn").addEventListener("click", function () {
    setReportType("found");
  });

  // Handle image upload & preview (keep small for Local Storage)
  var imageInput = document.getElementById("itemImageInput");
  imageInput.addEventListener("change", function () {
    var file = this.files[0];
    if (!file) {
      uploadedImageData = "";
      document.getElementById("imagePreviewBox").classList.add("hidden");
      return;
    }

    // Limit file size to 300 KB so Local Storage quota is not exceeded
    if (file.size > 300 * 1024) {
      showToast("Image must be smaller than 300 KB for Local Storage.", "error");
      this.value = "";
      uploadedImageData = "";
      document.getElementById("imagePreviewBox").classList.add("hidden");
      return;
    }

    var reader = new FileReader();
    reader.onload = function (e) {
      uploadedImageData = e.target.result;
      document.getElementById("imagePreview").src = uploadedImageData;
      document.getElementById("imagePreviewBox").classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  // Handle Reset button
  reportForm.addEventListener("reset", function () {
    uploadedImageData = "";
    document.getElementById("imagePreviewBox").classList.add("hidden");
    setTimeout(function () {
      document.getElementById("reporterName").value = user.name;
      document.getElementById("reporterId").value = user.studentId;
      document.getElementById("itemDate").value = new Date().toISOString().slice(0, 10);
    }, 10);
  });

  // Handle Form Submission
  reportForm.addEventListener("submit", function (event) {
    event.preventDefault();

    var itemName = document.getElementById("itemName").value.trim();
    var category = document.getElementById("itemCategory").value;
    var location = document.getElementById("itemLocation").value.trim();
    var date = document.getElementById("itemDate").value;
    var studentName = document.getElementById("reporterName").value.trim();
    var studentId = document.getElementById("reporterId").value.trim().toUpperCase();
    var contact = document.getElementById("reporterContact").value.trim();
    var description = document.getElementById("itemDescription").value.trim();
    var collectionLocation = document.getElementById("collectionLocation").value.trim();

    if (!itemName || !category || !location || !date || !studentName || !studentId || !contact || !description) {
      showToast("Please fill in all required fields.", "error");
      return;
    }

    if (selectedReportType === "found" && !collectionLocation) {
      showToast("Please enter a collection location for the found item.", "error");
      return;
    }

    if (!/^\d{10}$/.test(contact)) {
      showToast("Contact number must be a valid 10-digit number.", "error");
      return;
    }

    if (editingItemId) {
      var oldItem = getItemById(editingItemId);
      var updatedItem = {
        id: editingItemId,
        type: selectedReportType,
        name: itemName,
        category: category,
        location: location,
        date: date,
        description: description,
        studentName: studentName,
        studentId: studentId,
        contact: contact,
        collectionLocation: selectedReportType === "found" ? collectionLocation : "",
        image: uploadedImageData,
        status: oldItem ? oldItem.status : (selectedReportType === "found" ? "Found" : "Lost")
      };
      updateItem(updatedItem);
      showToast("Report " + editingItemId + " updated successfully!", "success");
      setTimeout(function () {
        window.location.href = "my-reports.html";
      }, 650);
    } else {
      var newId = generateReportId();
      var newItem = {
        id: newId,
        type: selectedReportType,
        name: itemName,
        category: category,
        location: location,
        date: date,
        description: description,
        studentName: studentName,
        studentId: studentId,
        contact: contact,
        collectionLocation: selectedReportType === "found" ? collectionLocation : "",
        image: uploadedImageData,
        status: selectedReportType === "found" ? "Found" : "Lost"
      };
      addItem(newItem);
      showToast("Report submitted! Unique ID: " + newId, "success");
      setTimeout(function () {
        window.location.href = selectedReportType === "found" ? "found.html" : "lost.html";
      }, 750);
    }
  });
}

// Render logged-in student's reports on my-reports.html
function renderMyReports() {
  var listContainer = document.getElementById("myReportsList");
  if (!listContainer) return;

  var user = requireAuth();
  if (!user) return;

  var myItems = getItemsByStudent(user.studentId);
  listContainer.innerHTML = "";

  if (myItems.length === 0) {
    listContainer.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-state-icon">📝</div>' +
        '<h3>No reports submitted yet</h3>' +
        '<p>You have not reported any lost or found items under Student ID ' + escapeHtml(user.studentId) + '.</p>' +
        '<div style="margin-top: 1rem;">' +
          '<a href="report.html" class="btn btn-primary btn-sm">Report an Item</a>' +
        '</div>' +
      '</div>';
    return;
  }

  for (var i = 0; i < myItems.length; i++) {
    var item = myItems[i];
    var row = document.createElement("div");
    row.className = "report-row";

    var markReturnedBtn = "";
    if (item.status !== "Returned") {
      markReturnedBtn =
        '<button type="button" class="btn btn-primary btn-sm mark-returned-btn" data-id="' + escapeHtml(item.id) + '">Mark as Returned</button>';
    }

    row.innerHTML =
      '<div class="report-row-info">' +
        '<h3>' + escapeHtml(item.name) + '</h3>' +
        '<div class="report-row-meta">' +
          '<span><strong>ID:</strong> ' + escapeHtml(item.id) + '</span>' +
          '<span><strong>Type:</strong> ' + (item.type === "lost" ? "Lost Item" : "Found Item") + '</span>' +
          '<span><strong>Date:</strong> ' + escapeHtml(item.date) + '</span>' +
          '<span><strong>Status:</strong> <span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + '</span></span>' +
        '</div>' +
      '</div>' +
      '<div class="report-row-actions">' +
        '<a href="report.html?edit=' + encodeURIComponent(item.id) + '" class="btn btn-outline btn-sm">Edit</a>' +
        markReturnedBtn +
        '<button type="button" class="btn btn-danger btn-sm delete-report-btn" data-id="' + escapeHtml(item.id) + '">Delete</button>' +
      '</div>';

    listContainer.appendChild(row);
  }

  // Attach Delete button handlers with confirmation dialog
  var deleteButtons = document.querySelectorAll(".delete-report-btn");
  for (var j = 0; j < deleteButtons.length; j++) {
    deleteButtons[j].addEventListener("click", function () {
      var idToDelete = this.getAttribute("data-id");
      showConfirmDialog("Are you sure you want to delete report " + idToDelete + "? This action cannot be undone.", function () {
        deleteItem(idToDelete);
        showToast("Report " + idToDelete + " deleted.", "success");
        renderMyReports();
      });
    });
  }

  // Attach Mark as Returned button handlers
  var returnButtons = document.querySelectorAll(".mark-returned-btn");
  for (var k = 0; k < returnButtons.length; k++) {
    returnButtons[k].addEventListener("click", function () {
      var idToReturn = this.getAttribute("data-id");
      updateItemStatus(idToReturn, "Returned");
      showToast("Report " + idToReturn + " marked as Returned!", "success");
      renderMyReports();
    });
  }
}

document.addEventListener("DOMContentLoaded", function () {
  initReportFormPage();
  renderMyReports();
});

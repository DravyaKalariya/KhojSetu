/* ==========================================================================
   items.js - Display, Search, Filter, Sort, Details Modal & Claim Modal
              for lost.html and found.html
   ========================================================================== */

var currentPageType = ""; // "lost" or "found"
var selectedClaimItemId = null;

// Populate category and location filter dropdowns dynamically
function populateFilterDropdowns(items) {
  var categorySelect = document.getElementById("filterCategory");
  var locationSelect = document.getElementById("filterLocation");

  if (categorySelect) {
    categorySelect.innerHTML = '<option value="all">All Categories</option>';
    for (var i = 0; i < ITEM_CATEGORIES.length; i++) {
      var opt = document.createElement("option");
      opt.value = ITEM_CATEGORIES[i];
      opt.textContent = ITEM_CATEGORIES[i];
      categorySelect.appendChild(opt);
    }
  }

  if (locationSelect) {
    var locations = [];
    for (var j = 0; j < items.length; j++) {
      var loc = items[j].location;
      if (locations.indexOf(loc) === -1) {
        locations.push(loc);
      }
    }
    locations.sort();

    locationSelect.innerHTML = '<option value="all">All Locations</option>';
    for (var k = 0; k < locations.length; k++) {
      var locOpt = document.createElement("option");
      locOpt.value = locations[k];
      locOpt.textContent = locations[k];
      locationSelect.appendChild(locOpt);
    }
  }
}

// Filter, sort, and render items on the page
function renderFilteredItems() {
  var container = document.getElementById("itemsGrid");
  if (!container) return;

  var allItems = getAllItems();
  var searchText = document.getElementById("searchInput").value.trim().toLowerCase();
  var categoryFilter = document.getElementById("filterCategory").value;
  var locationFilter = document.getElementById("filterLocation").value;
  var sortOrder = document.getElementById("sortDate").value;

  var filtered = [];
  for (var i = 0; i < allItems.length; i++) {
    var item = allItems[i];
    if (item.type !== currentPageType) {
      continue;
    }
    if (searchText && item.name.toLowerCase().indexOf(searchText) === -1) {
      continue;
    }
    if (categoryFilter !== "all" && item.category !== categoryFilter) {
      continue;
    }
    if (locationFilter !== "all" && item.location !== locationFilter) {
      continue;
    }
    filtered.push(item);
  }

  // Sort by date
  filtered.sort(function (a, b) {
    if (sortOrder === "oldest") {
      return a.date.localeCompare(b.date);
    }
    return b.date.localeCompare(a.date);
  });

  container.innerHTML = "";

  if (filtered.length === 0) {
    container.innerHTML =
      '<div class="empty-state" style="grid-column: 1 / -1;">' +
        '<div class="empty-state-icon">🔍</div>' +
        '<h3>No matching items found</h3>' +
        '<p>Try clearing your search or changing the category and location filters.</p>' +
      '</div>';
    return;
  }

  for (var j = 0; j < filtered.length; j++) {
    var current = filtered[j];
    var imgSrc = current.image ? current.image : getPlaceholderImage(current.category);
    var card = document.createElement("article");
    card.className = "item-card";

    var collectionHtml = "";
    if (currentPageType === "found" && current.collectionLocation) {
      collectionHtml = "<span><strong>Collection Point:</strong> " + escapeHtml(current.collectionLocation) + "</span>";
    }

    var claimBtnHtml = "";
    if (currentPageType === "found" && current.status === "Found") {
      claimBtnHtml = '<button type="button" class="btn btn-primary btn-sm claim-btn" data-id="' + escapeHtml(current.id) + '">Claim Item</button>';
    }

    card.innerHTML =
      '<img src="' + imgSrc + '" alt="' + escapeHtml(current.name) + '" class="item-card-img">' +
      '<div class="item-card-body">' +
        '<div class="item-card-top">' +
          '<h3 class="item-title">' + escapeHtml(current.name) + '</h3>' +
          '<span class="badge ' + getStatusBadgeClass(current.status) + '">' + escapeHtml(current.status) + '</span>' +
        '</div>' +
        '<div class="item-meta">' +
          '<span><strong>Category:</strong> ' + escapeHtml(current.category) + '</span>' +
          '<span><strong>' + (currentPageType === "found" ? "Found At:" : "Last Seen:") + '</strong> ' + escapeHtml(current.location) + '</span>' +
          '<span><strong>Date:</strong> ' + escapeHtml(current.date) + '</span>' +
          collectionHtml +
        '</div>' +
        '<p class="item-desc">' + escapeHtml(current.description.slice(0, 90)) + (current.description.length > 90 ? "..." : "") + '</p>' +
        '<div class="item-card-actions">' +
          '<button type="button" class="btn btn-outline btn-sm details-btn" data-id="' + escapeHtml(current.id) + '">View Details</button>' +
          claimBtnHtml +
        '</div>' +
      '</div>';

    container.appendChild(card);
  }

  attachCardButtonListeners();
}

// Attach click events for View Details and Claim Item buttons
function attachCardButtonListeners() {
  var detailButtons = document.querySelectorAll(".details-btn");
  for (var i = 0; i < detailButtons.length; i++) {
    detailButtons[i].addEventListener("click", function () {
      openDetailsModal(this.getAttribute("data-id"));
    });
  }

  var claimButtons = document.querySelectorAll(".claim-btn");
  for (var j = 0; j < claimButtons.length; j++) {
    claimButtons[j].addEventListener("click", function () {
      openClaimModal(this.getAttribute("data-id"));
    });
  }
}

// Open the View Details modal with full item information
function openDetailsModal(itemId) {
  var item = getItemById(itemId);
  var modalBackdrop = document.getElementById("detailsModal");
  if (!item || !modalBackdrop) return;

  var imgSrc = item.image ? item.image : getPlaceholderImage(item.category);
  document.getElementById("modalItemImage").src = imgSrc;
  document.getElementById("modalItemName").textContent = item.name;
  document.getElementById("modalItemStatus").innerHTML =
    '<span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + '</span>';

  var collectionRow = item.collectionLocation
    ? "<p><strong>Collection Location:</strong> " + escapeHtml(item.collectionLocation) + "</p>"
    : "";

  document.getElementById("modalItemDetails").innerHTML =
    "<p><strong>Report ID:</strong> " + escapeHtml(item.id) + "</p>" +
    "<p><strong>Category:</strong> " + escapeHtml(item.category) + "</p>" +
    "<p><strong>Location:</strong> " + escapeHtml(item.location) + "</p>" +
    "<p><strong>Date:</strong> " + escapeHtml(item.date) + "</p>" +
    collectionRow +
    "<p><strong>Reported By:</strong> " + escapeHtml(item.studentName) + " (" + escapeHtml(item.studentId) + ")</p>" +
    "<p><strong>Contact (Masked for Privacy):</strong> " + escapeHtml(maskContactNumber(item.contact)) + "</p>" +
    "<p><strong>Description:</strong> " + escapeHtml(item.description) + "</p>" +
    '<div class="demo-note">Ownership verification is handled manually by the finder or college office using your Student ID and item details.</div>';

  modalBackdrop.classList.remove("hidden");
}

// Open the Claim Item modal on found.html
function openClaimModal(itemId) {
  var item = getItemById(itemId);
  var claimModal = document.getElementById("claimModal");
  if (!item || !claimModal) return;

  selectedClaimItemId = itemId;
  document.getElementById("claimItemTitle").textContent = "Claim: " + item.name + " (" + item.id + ")";

  // Pre-fill logged-in student details
  var user = getLoggedInUser();
  if (user) {
    document.getElementById("claimStudentName").value = user.name;
    document.getElementById("claimStudentId").value = user.studentId;
  }

  document.getElementById("claimContact").value = "";
  document.getElementById("claimDetails").value = "";
  claimModal.classList.remove("hidden");
}

// Initialize Lost or Found page
document.addEventListener("DOMContentLoaded", function () {
  var pageContainer = document.getElementById("itemsGrid");
  if (!pageContainer) return;

  var user = requireAuth();
  if (!user) return;

  currentPageType = pageContainer.getAttribute("data-page-type"); // "lost" or "found"

  var itemsOfType = [];
  var allItems = getAllItems();
  for (var i = 0; i < allItems.length; i++) {
    if (allItems[i].type === currentPageType) {
      itemsOfType.push(allItems[i]);
    }
  }

  populateFilterDropdowns(itemsOfType);
  renderFilteredItems();

  // Filter & Search event listeners
  document.getElementById("searchInput").addEventListener("input", renderFilteredItems);
  document.getElementById("filterCategory").addEventListener("change", renderFilteredItems);
  document.getElementById("filterLocation").addEventListener("change", renderFilteredItems);
  document.getElementById("sortDate").addEventListener("change", renderFilteredItems);

  document.getElementById("clearFiltersBtn").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("filterCategory").value = "all";
    document.getElementById("filterLocation").value = "all";
    document.getElementById("sortDate").value = "newest";
    renderFilteredItems();
  });

  // Details Modal close button
  var closeDetailsBtn = document.getElementById("closeDetailsModal");
  if (closeDetailsBtn) {
    closeDetailsBtn.addEventListener("click", function () {
      document.getElementById("detailsModal").classList.add("hidden");
    });
  }

  // Claim Modal close & submit
  var closeClaimBtn = document.getElementById("closeClaimModal");
  if (closeClaimBtn) {
    closeClaimBtn.addEventListener("click", function () {
      document.getElementById("claimModal").classList.add("hidden");
    });
  }

  var claimForm = document.getElementById("claimForm");
  if (claimForm) {
    claimForm.addEventListener("submit", function (event) {
      event.preventDefault();

      var claimantName = document.getElementById("claimStudentName").value.trim();
      var claimantId = document.getElementById("claimStudentId").value.trim().toUpperCase();
      var claimantContact = document.getElementById("claimContact").value.trim();
      var identifyingDetails = document.getElementById("claimDetails").value.trim();

      if (!claimantName || !claimantId || !claimantContact || !identifyingDetails) {
        showToast("Please fill in all claim fields.", "error");
        return;
      }

      if (!/^\d{10}$/.test(claimantContact)) {
        showToast("Please enter a valid 10-digit contact number.", "error");
        return;
      }

      addClaim({
        itemId: selectedClaimItemId,
        studentName: claimantName,
        studentId: claimantId,
        contact: claimantContact,
        details: identifyingDetails,
        submittedAt: new Date().toISOString().slice(0, 10)
      });

      updateItemStatus(selectedClaimItemId, "Claimed");
      document.getElementById("claimModal").classList.add("hidden");
      showToast("Demo claim submitted! Please verify ownership with the finder or college office.", "success");
      renderFilteredItems();
    });
  }
});

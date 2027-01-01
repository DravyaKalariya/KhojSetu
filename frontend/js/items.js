// ============================================================================
// frontend/js/items.js - Lost & Found Directory, Search, Filters, Details & Claim
// ============================================================================

var currentPageType = "";
var currentUser = null;
var activeClaimItemId = null;

function populateCategories() {
  var select = document.getElementById("filterCategory");
  if (!select) return;
  select.innerHTML = '<option value="all">All Categories</option>';
  for (var i = 0; i < ITEM_CATEGORIES.length; i++) {
    var opt = document.createElement("option");
    opt.value = ITEM_CATEGORIES[i];
    opt.textContent = ITEM_CATEGORIES[i];
    select.appendChild(opt);
  }
}

async function fetchAndRenderItems() {
  var grid = document.getElementById("itemsGrid");
  if (!grid) return;

  var search = document.getElementById("searchInput").value.trim();
  var category = document.getElementById("filterCategory").value;
  var location = document.getElementById("filterLocation").value.trim();
  var sort = document.getElementById("sortDate").value;

  var query =
    "?type=" + encodeURIComponent(currentPageType) +
    "&search=" + encodeURIComponent(search) +
    "&category=" + encodeURIComponent(category) +
    "&location=" + encodeURIComponent(location) +
    "&sort=" + encodeURIComponent(sort);

  grid.innerHTML =
    '<div class="loading-box" style="grid-column: 1 / -1;">' +
      '<div class="loading-spinner"></div>' +
      '<span>Loading items...</span>' +
    '</div>';

  try {
    var data = await apiRequest("/api/items" + query, { method: "GET" });
    var items = data.items || [];
    grid.innerHTML = "";

    if (items.length === 0) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1;">' +
          '<div class="empty-state-icon">🔍</div>' +
          '<h3>No matching items found</h3>' +
          '<p>Try clearing your search or changing the category and location filters.</p>' +
        '</div>';
      return;
    }

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var card = document.createElement("article");
      card.className = "item-card";

      var collectionHtml = "";
      if (currentPageType === "found" && item.collection_location) {
        collectionHtml = "<span><strong>Collection Point:</strong> " + escapeHtml(item.collection_location) + "</span>";
      }

      var claimBtnHtml = "";
      if (currentPageType === "found" && item.status !== "Returned") {
        claimBtnHtml =
          '<button type="button" class="btn btn-primary btn-sm claim-btn" data-id="' + item.id + '" data-name="' + escapeHtml(item.item_name) + '" data-finder="' + escapeHtml(item.reporter_name) + '" data-phone="' + escapeHtml(item.reporter_phone || "") + '">Contact Finder</button>';
      }

      card.innerHTML =
        '<img src="' + getItemImageUrl(item.image_path, item.category) + '" alt="' + escapeHtml(item.item_name) + '" class="item-card-img">' +
        '<div class="item-card-body">' +
          '<div class="item-card-top">' +
            '<h3 class="item-title">' + escapeHtml(item.item_name) + '</h3>' +
            '<span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + '</span>' +
          '</div>' +
          '<div class="item-meta">' +
            '<span><strong>Category:</strong> ' + escapeHtml(item.category) + '</span>' +
            '<span><strong>' + (currentPageType === "found" ? "Found At:" : "Last Seen:") + '</strong> ' + escapeHtml(item.location) + '</span>' +
            '<span><strong>Date:</strong> ' + escapeHtml(item.item_date) + '</span>' +
            collectionHtml +
          '</div>' +
          '<p class="item-desc">' + escapeHtml(item.description.slice(0, 90)) + (item.description.length > 90 ? "..." : "") + '</p>' +
          '<div class="item-card-actions">' +
            '<button type="button" class="btn btn-outline btn-sm details-btn" data-id="' + item.id + '">View Details</button>' +
            claimBtnHtml +
          '</div>' +
        '</div>';

      grid.appendChild(card);
    }

    attachItemCardEvents();
  } catch (error) {
    grid.innerHTML = "";
    showToast(error.message, "error");
  }
}

function attachItemCardEvents() {
  var detailBtns = document.querySelectorAll(".details-btn");
  for (var i = 0; i < detailBtns.length; i++) {
    detailBtns[i].addEventListener("click", function () {
      openDetailsModal(this.getAttribute("data-id"));
    });
  }

  var claimBtns = document.querySelectorAll(".claim-btn");
  for (var j = 0; j < claimBtns.length; j++) {
    claimBtns[j].addEventListener("click", function () {
      openClaimModal(
        this.getAttribute("data-id"),
        this.getAttribute("data-name"),
        this.getAttribute("data-finder"),
        this.getAttribute("data-phone")
      );
    });
  }
}

async function openDetailsModal(itemId) {
  var modal = document.getElementById("detailsModal");
  if (!modal) return;

  try {
    var data = await apiRequest("/api/items/" + itemId, { method: "GET" });
    var item = data.item;

    document.getElementById("modalItemImage").src = getItemImageUrl(item.image_path, item.category);
    document.getElementById("modalItemName").textContent = item.item_name;
    document.getElementById("modalItemStatus").innerHTML =
      '<span class="badge ' + getStatusBadgeClass(item.status) + '">' + escapeHtml(item.status) + '</span>';

    var collectionRow = item.collection_location
      ? "<p><strong>Collection Location:</strong> " + escapeHtml(item.collection_location) + "</p>"
      : "";

    document.getElementById("modalItemDetails").innerHTML =
      "<p><strong>Report ID:</strong> #" + item.id + "</p>" +
      "<p><strong>Category:</strong> " + escapeHtml(item.category) + "</p>" +
      "<p><strong>Location:</strong> " + escapeHtml(item.location) + "</p>" +
      "<p><strong>Date:</strong> " + escapeHtml(item.item_date) + "</p>" +
      collectionRow +
      "<p><strong>Reported By:</strong> " + escapeHtml(item.reporter_name) + " (" + escapeHtml(item.reporter_student_id) + ")</p>" +
      "<p><strong>Description:</strong> " + escapeHtml(item.description) + "</p>" +
      '<div class="demo-note">Private phone numbers and claim evidence are hidden for student privacy.</div>';

    modal.classList.remove("hidden");
  } catch (error) {
    showToast(error.message, "error");
  }
}

function openClaimModal(itemId, itemName, finderName, finderPhone) {
  var modal = document.getElementById("claimModal");
  if (!modal || !currentUser) return;

  activeClaimItemId = itemId;
  document.getElementById("claimItemTitle").textContent = "Contact Finder: " + itemName;

  var infoBox = document.getElementById("finderContactInfo");
  if (infoBox) {
    var phoneLine = finderPhone
      ? "<br><strong>Finder Phone:</strong> " + escapeHtml(finderPhone)
      : "<br><strong>Finder Phone:</strong> Hidden until finder accepts your request";
    infoBox.innerHTML =
      "<strong>Finder:</strong> " + escapeHtml(finderName || "Student") +
      phoneLine +
      "<br><small>Describe identifying features below so the finder can verify ownership.</small>";
  }

  document.getElementById("claimStudentName").value = currentUser.name;
  document.getElementById("claimStudentId").value = currentUser.student_id;
  document.getElementById("claimContact").value = currentUser.phone || "";
  document.getElementById("claimOwnershipDesc").value = "";
  document.getElementById("claimIdentifyingDetails").value = "";
  var pEl = document.getElementById("claimPurchaseDetails");
  if (pEl) pEl.value = "";
  var aEl = document.getElementById("claimAdditionalInfo");
  if (aEl) aEl.value = "";
  modal.classList.remove("hidden");
}

document.addEventListener("DOMContentLoaded", async function () {
  var grid = document.getElementById("itemsGrid");
  if (!grid) return;

  currentUser = await requireLogin();
  if (!currentUser) return;

  currentPageType = grid.getAttribute("data-page-type");
  populateCategories();
  fetchAndRenderItems();

  document.getElementById("searchInput").addEventListener("input", fetchAndRenderItems);
  document.getElementById("filterCategory").addEventListener("change", fetchAndRenderItems);
  document.getElementById("filterLocation").addEventListener("input", fetchAndRenderItems);
  document.getElementById("sortDate").addEventListener("change", fetchAndRenderItems);

  document.getElementById("clearFiltersBtn").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("filterCategory").value = "all";
    document.getElementById("filterLocation").value = "";
    document.getElementById("sortDate").value = "newest";
    fetchAndRenderItems();
  });

  var closeDetails = document.getElementById("closeDetailsModal");
  if (closeDetails) {
    closeDetails.addEventListener("click", function () {
      document.getElementById("detailsModal").classList.add("hidden");
    });
  }

  var closeClaim = document.getElementById("closeClaimModal");
  if (closeClaim) {
    closeClaim.addEventListener("click", function () {
      document.getElementById("claimModal").classList.add("hidden");
    });
  }

  var claimForm = document.getElementById("claimForm");
  if (claimForm) {
    claimForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      var ownershipDesc = document.getElementById("claimOwnershipDesc").value.trim();
      var identifyingDetails = document.getElementById("claimIdentifyingDetails").value.trim();
      var purchaseEl = document.getElementById("claimPurchaseDetails");
      var additionalEl = document.getElementById("claimAdditionalInfo");
      var purchaseDetails = purchaseEl ? purchaseEl.value.trim() : "";
      var additionalInfo = additionalEl ? additionalEl.value.trim() : "";

      if (!ownershipDesc || !identifyingDetails) {
        showToast("Please provide ownership description and identifying details.", "error");
        return;
      }

      var submitBtn = document.getElementById("claimSubmitBtn");
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";

      try {
        var res = await apiRequest("/api/claims", {
          method: "POST",
          body: JSON.stringify({
            item_id: activeClaimItemId,
            ownership_description: ownershipDesc,
            identifying_details: identifyingDetails,
            purchase_details: purchaseDetails,
            additional_info: additionalInfo
          })
        });

        document.getElementById("claimModal").classList.add("hidden");
        showToast(res.message, "success");
        fetchAndRenderItems();
      } catch (error) {
        showToast(error.message, "error");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Claim";
      }
    });
  }
});

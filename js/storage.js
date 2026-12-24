/* ==========================================================================
   storage.js - Handles all Browser Local Storage operations for KhojSetu
   Note: Local Storage only saves data in the current browser and device.
   ========================================================================== */

var STORAGE_KEYS = {
  USER: "khojsetu_user",
  ITEMS: "khojsetu_items",
  CLAIMS: "khojsetu_claims",
  THEME: "khojsetu_theme"
};

// Categories supported across the platform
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

// Return a matching local SVG placeholder image based on item category
function getPlaceholderImage(category) {
  if (category === "Electronics") {
    return "assets/placeholder-electronics.svg";
  } else if (category === "Books" || category === "Stationery") {
    return "assets/placeholder-books.svg";
  } else if (category === "ID Cards") {
    return "assets/placeholder-idcard.svg";
  } else if (category === "Bags") {
    return "assets/placeholder-bag.svg";
  }
  return "assets/placeholder-general.svg";
}

// Mask contact numbers so full student phone numbers are never publicly exposed
function maskContactNumber(phone) {
  if (!phone || phone.length < 4) {
    return "Not available";
  }
  var lastFour = phone.slice(-4);
  return "XXXXXX" + lastFour;
}

// 10 realistic sample college items loaded on first visit
var SAMPLE_ITEMS = [
  {
    id: "KS-1001",
    type: "lost",
    name: "Casio fx-991EX Scientific Calculator",
    category: "Electronics",
    location: "Engineering Block A",
    date: "2026-12-18",
    description: "Black scientific calculator with a small name sticker 'Aarav' on the back cover. Lost after the Maths lecture in Room A-204.",
    studentName: "Aarav Sharma",
    studentId: "CSE2026001",
    contact: "9876543210",
    collectionLocation: "",
    image: "",
    status: "Lost"
  },
  {
    id: "KS-1002",
    type: "found",
    name: "College Student ID Card",
    category: "ID Cards",
    location: "Central Library",
    date: "2026-12-19",
    description: "Found near the second-floor reading tables. Belongs to a first-year Mechanical Engineering student.",
    studentName: "Priya Verma",
    studentId: "ECE2026014",
    contact: "9812345678",
    collectionLocation: "Central Library Help Desk",
    image: "",
    status: "Found"
  },
  {
    id: "KS-1003",
    type: "lost",
    name: "Data Structures & Algorithms Textbook",
    category: "Books",
    location: "Cafeteria",
    date: "2026-12-20",
    description: "Green paperback textbook with handwritten sticky notes inside Chapter 3.",
    studentName: "Rohan Mehta",
    studentId: "CSE2026022",
    contact: "9823456789",
    collectionLocation: "",
    image: "",
    status: "Lost"
  },
  {
    id: "KS-1004",
    type: "found",
    name: "Navy Blue Wildcraft Backpack",
    category: "Bags",
    location: "Main Auditorium",
    date: "2026-12-20",
    description: "Left behind near row G after the orientation seminar. Contains a notebook and pencil pouch.",
    studentName: "Sneha Nair",
    studentId: "IT2026009",
    contact: "9898765432",
    collectionLocation: "Student Affairs Office (Block C)",
    image: "",
    status: "Found"
  },
  {
    id: "KS-1005",
    type: "found",
    name: "Hostel Room Keychain (Key #B-312)",
    category: "Keys",
    location: "Sports Complex",
    date: "2026-12-21",
    description: "Single silver key attached to a green rubber wristband found near the badminton court.",
    studentName: "Kabir Singh",
    studentId: "ME2026031",
    contact: "9845612340",
    collectionLocation: "Hostel Block B Warden Desk",
    image: "",
    status: "Claimed"
  },
  {
    id: "KS-1006",
    type: "lost",
    name: "boAt Wireless Earbuds Case",
    category: "Electronics",
    location: "Computer Lab 2",
    date: "2026-12-21",
    description: "Matte black charging case with a tiny scratch on the lid. Dropped near workstation 14.",
    studentName: "Aarav Sharma",
    studentId: "CSE2026001",
    contact: "9876543210",
    collectionLocation: "",
    image: "",
    status: "Lost"
  },
  {
    id: "KS-1007",
    type: "found",
    name: "Stainless Steel Insulated Water Bottle",
    category: "Accessories",
    location: "Engineering Block A",
    date: "2026-12-22",
    description: "Silver 750ml bottle with a college tech-fest sticker on the side.",
    studentName: "Ananya Joshi",
    studentId: "CSE2026045",
    contact: "9811223344",
    collectionLocation: "Block A Security Guard Cabin",
    image: "",
    status: "Found"
  },
  {
    id: "KS-1008",
    type: "lost",
    name: "Grey Zip-Up College Hoodie",
    category: "Clothing",
    location: "Sports Complex",
    date: "2026-12-22",
    description: "Medium size grey hoodie left on the bleachers during evening practice.",
    studentName: "Vikram Patel",
    studentId: "CE2026018",
    contact: "9833445566",
    collectionLocation: "",
    image: "",
    status: "Returned"
  },
  {
    id: "KS-1009",
    type: "found",
    name: "Geometry & Engineering Drawing Kit",
    category: "Stationery",
    location: "Drawing Hall 1",
    date: "2026-12-23",
    description: "Plastic box containing compass, divider, and scale left on desk 8.",
    studentName: "Diya Kulkarni",
    studentId: "ECE2026027",
    contact: "9855667788",
    collectionLocation: "Drawing Hall Lab Assistant Desk",
    image: "",
    status: "Found"
  },
  {
    id: "KS-1010",
    type: "found",
    name: "Black Rimless Spectacles in Case",
    category: "Others",
    location: "Parking Area",
    date: "2026-12-23",
    description: "Hard brown glasses case found near the bicycle stand.",
    studentName: "Aarav Sharma",
    studentId: "CSE2026001",
    contact: "9876543210",
    collectionLocation: "Main Gate Security Office",
    image: "",
    status: "Returned"
  }
];

// Initialize sample items only once when Local Storage is empty
function initializeSampleData() {
  var existing = localStorage.getItem(STORAGE_KEYS.ITEMS);
  if (!existing) {
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(SAMPLE_ITEMS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.CLAIMS)) {
    localStorage.setItem(STORAGE_KEYS.CLAIMS, JSON.stringify([]));
  }
}

// Get all items array from Local Storage
function getAllItems() {
  initializeSampleData();
  var raw = localStorage.getItem(STORAGE_KEYS.ITEMS);
  try {
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

// Save all items array to Local Storage
function saveAllItems(items) {
  localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
}

// Find a single item by its unique Report ID
function getItemById(id) {
  var items = getAllItems();
  for (var i = 0; i < items.length; i++) {
    if (items[i].id === id) {
      return items[i];
    }
  }
  return null;
}

// Add a new reported item at the beginning of the list
function addItem(newItem) {
  var items = getAllItems();
  items.unshift(newItem);
  saveAllItems(items);
}

// Update an existing item by matching its ID
function updateItem(updatedItem) {
  var items = getAllItems();
  for (var i = 0; i < items.length; i++) {
    if (items[i].id === updatedItem.id) {
      items[i] = updatedItem;
      break;
    }
  }
  saveAllItems(items);
}

// Delete an item by its ID
function deleteItem(id) {
  var items = getAllItems();
  var remaining = [];
  for (var i = 0; i < items.length; i++) {
    if (items[i].id !== id) {
      remaining.push(items[i]);
    }
  }
  saveAllItems(remaining);
}

// Update only the status of an item (Lost, Found, Claimed, Returned)
function updateItemStatus(id, newStatus) {
  var items = getAllItems();
  for (var i = 0; i < items.length; i++) {
    if (items[i].id === id) {
      items[i].status = newStatus;
      break;
    }
  }
  saveAllItems(items);
}

// Filter items submitted by a specific student ID
function getItemsByStudent(studentId) {
  var items = getAllItems();
  var myItems = [];
  for (var i = 0; i < items.length; i++) {
    if (items[i].studentId.toUpperCase() === studentId.toUpperCase()) {
      myItems.push(items[i]);
    }
  }
  return myItems;
}

// Generate a unique report ID such as KS-1011
function generateReportId() {
  var items = getAllItems();
  var maxNum = 1000;
  for (var i = 0; i < items.length; i++) {
    var parts = items[i].id.split("-");
    if (parts.length === 2) {
      var num = parseInt(parts[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  return "KS-" + (maxNum + 1);
}

// Save demo claim request in Local Storage
function addClaim(claim) {
  initializeSampleData();
  var raw = localStorage.getItem(STORAGE_KEYS.CLAIMS);
  var claims = raw ? JSON.parse(raw) : [];
  claims.push(claim);
  localStorage.setItem(STORAGE_KEYS.CLAIMS, JSON.stringify(claims));
}

// User Session Functions (Demo Login Only)
function saveLoggedInUser(user) {
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
}

function getLoggedInUser() {
  var raw = localStorage.getItem(STORAGE_KEYS.USER);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function clearLoggedInUser() {
  localStorage.removeItem(STORAGE_KEYS.USER);
}

// Theme Preference Functions
function getSavedTheme() {
  return localStorage.getItem(STORAGE_KEYS.THEME) || "light";
}

function saveTheme(theme) {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

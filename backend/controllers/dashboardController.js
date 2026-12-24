// ============================================================================
// controllers/dashboardController.js - Live Dashboard Statistics (MongoDB)
// ============================================================================

const Item = require("../models/Item");

// GET /api/dashboard/stats
async function getDashboardStats(req, res) {
  try {
    const [totalItems, lostItems, foundItems, returnedItems, recentDocs] = await Promise.all([
      Item.countDocuments(),
      Item.countDocuments({ type: "lost" }),
      Item.countDocuments({ type: "found" }),
      Item.countDocuments({ status: "Returned" }),
      Item.find().sort({ createdAt: -1 }).limit(3)
    ]);

    const recentItems = recentDocs.map(function (doc) {
      return {
        id: doc._id.toString(),
        item_name: doc.item_name,
        type: doc.type,
        category: doc.category,
        location: doc.location,
        item_date: doc.item_date,
        image_path: doc.image_path,
        description: doc.description,
        status: doc.status
      };
    });

    res.json({
      stats: {
        totalItems: totalItems,
        lostItems: lostItems,
        foundItems: foundItems,
        returnedItems: returnedItems
      },
      recentItems: recentItems
    });
  } catch (error) {
    console.error("Dashboard stats error:", error.message);
    res.status(500).json({ error: "Failed to load dashboard statistics." });
  }
}

module.exports = {
  getDashboardStats
};

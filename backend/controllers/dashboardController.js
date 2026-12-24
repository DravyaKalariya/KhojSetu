// ============================================================================
// controllers/dashboardController.js - Live Dashboard Statistics
// ============================================================================

const { pool } = require("../config/db");

// GET /api/dashboard/stats
async function getDashboardStats(req, res) {
  try {
    const [counts] = await pool.query(
      "SELECT " +
        "COUNT(*) AS totalItems, " +
        "SUM(CASE WHEN type = 'lost' THEN 1 ELSE 0 END) AS lostItems, " +
        "SUM(CASE WHEN type = 'found' THEN 1 ELSE 0 END) AS foundItems, " +
        "SUM(CASE WHEN status = 'Returned' THEN 1 ELSE 0 END) AS returnedItems " +
        "FROM items"
    );

    const [recentItems] = await pool.query(
      "SELECT id, item_name, type, category, location, DATE_FORMAT(item_date, '%Y-%m-%d') AS item_date, " +
        "image_path, description, status " +
        "FROM items ORDER BY created_at DESC LIMIT 3"
    );

    res.json({
      stats: {
        totalItems: Number(counts[0].totalItems) || 0,
        lostItems: Number(counts[0].lostItems) || 0,
        foundItems: Number(counts[0].foundItems) || 0,
        returnedItems: Number(counts[0].returnedItems) || 0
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

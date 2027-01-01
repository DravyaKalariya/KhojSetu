// ============================================================================
// controllers/notificationController.js - Student Notification Endpoints
// ============================================================================

const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// GET /api/notifications - Fetch logged-in student's notifications & unread count
async function getMyNotifications(req, res) {
  try {
    const userId = req.session.user.id;
    const docs = await Notification.find({ recipient_id: userId })
      .populate("sender_id", "name")
      .populate("item_id", "item_name status")
      .populate("claim_id", "status ownership_details")
      .sort({ createdAt: -1 })
      .limit(50);

    let unreadCount = 0;
    const notifications = docs.map(function (n) {
      if (!n.is_read) unreadCount++;
      return {
        id: n._id.toString(),
        type: n.type,
        title: n.title,
        message: n.message,
        is_read: n.is_read,
        sender_name: n.sender_id ? n.sender_id.name : "Student",
        item_id: n.item_id ? n.item_id._id.toString() : "",
        item_name: n.item_id ? n.item_id.item_name : "Item",
        claim_id: n.claim_id ? n.claim_id._id.toString() : "",
        claim_status: n.claim_id ? n.claim_id.status : "",
        ownership_details: n.claim_id ? n.claim_id.ownership_details : "",
        created_at: n.createdAt ? n.createdAt.toISOString() : ""
      };
    });

    res.json({
      unreadCount: unreadCount,
      notifications: notifications
    });
  } catch (error) {
    console.error("Get notifications error:", error.message);
    res.status(500).json({ error: "Failed to load notifications." });
  }
}

// PATCH /api/notifications/:id/read - Mark one notification as read
async function markAsRead(req, res) {
  try {
    const notifId = req.params.id;
    const userId = req.session.user.id;

    if (!mongoose.Types.ObjectId.isValid(notifId)) {
      return res.status(400).json({ error: "Invalid notification ID." });
    }

    const notif = await Notification.findOne({ _id: notifId, recipient_id: userId });
    if (!notif) {
      return res.status(404).json({ error: "Notification not found." });
    }

    notif.is_read = true;
    await notif.save();
    res.json({ message: "Notification marked as read." });
  } catch (error) {
    console.error("Mark notification read error:", error.message);
    res.status(500).json({ error: "Failed to update notification." });
  }
}

// PATCH /api/notifications/read-all - Mark all notifications as read
async function markAllAsRead(req, res) {
  try {
    const userId = req.session.user.id;
    await Notification.updateMany({ recipient_id: userId, is_read: false }, { is_read: true });
    res.json({ message: "All notifications marked as read." });
  } catch (error) {
    console.error("Mark all read error:", error.message);
    res.status(500).json({ error: "Failed to mark notifications as read." });
  }
}

module.exports = {
  getMyNotifications,
  markAsRead,
  markAllAsRead
};

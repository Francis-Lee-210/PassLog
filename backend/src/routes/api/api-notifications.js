import express from "express";
import * as notificationsDao from "../../data/notifications-dao.js";
import { authRequired } from "../../middleware/auth.js";

const router = express.Router();

/**
 * GET /api/notifications
 * 获取当前用户的通知列表
 * @param {string} query.limit - 每页数量
 * @param {string} query.offset - 偏移量
 * @param {string} query.unreadOnly - 是否只获取未读通知
 * @returns {Array} 通知列表
 */
router.get("/", authRequired, async (req, res) => {
  try {
    const { limit, offset, unreadOnly } = req.query;
    const userId = req.user.id;
    
    const notifications = await notificationsDao.getUserNotifications(userId, {
      limit: parseInt(limit) || 20,
      offset: parseInt(offset) || 0,
      unreadOnly: unreadOnly === "true"
    });
    
    res.json(notifications);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ error: error.message || "Failed to fetch notifications" });
  }
});

/**
 * GET /api/notifications/unread-count
 * 获取当前用户的未读通知数量
 * @returns {object} { count: number }
 */
router.get("/unread-count", authRequired, async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await notificationsDao.getUnreadNotificationsCount(userId);
    
    res.json({ count });
  } catch (error) {
    console.error("Error getting unread count:", error);
    res.status(500).json({ error: error.message || "Failed to get unread notifications count" });
  }
});

/**
 * PUT /api/notifications/:id/read
 * 标记通知为已读
 * @param {number} params.id - 通知ID
 * @returns {object} { message: string }
 */
router.put("/:id/read", authRequired, async (req, res) => {
  try {
    const notificationId = req.params.id;
    const userId = req.user.id;
    
    await notificationsDao.markNotificationAsRead(notificationId, userId);
    
    res.json({ message: "Notification marked as read" });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(400).json({ error: error.message || "Failed to mark notification as read" });
  }
});

/**
 * PUT /api/notifications/read-all
 * 标记所有通知为已读
 * @returns {object} { message: string }
 */
router.put("/read-all", authRequired, async (req, res) => {
  try {
    const userId = req.user.id;
    
    await notificationsDao.markAllNotificationsAsRead(userId);
    
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    res.status(500).json({ error: error.message || "Failed to mark all notifications as read" });
  }
});

/**
 * DELETE /api/notifications/:id
 * 删除通知
 * @param {number} params.id - 通知ID
 * @returns {object} { message: string }
 */
router.delete("/:id", authRequired, async (req, res) => {
  try {
    const notificationId = req.params.id;
    const userId = req.user.id;
    
    await notificationsDao.deleteNotification(notificationId, userId);
    
    res.json({ message: "Notification deleted" });
  } catch (error) {
    console.error("Error deleting notification:", error);
    res.status(400).json({ error: error.message || "Failed to delete notification" });
  }
});

export default router;
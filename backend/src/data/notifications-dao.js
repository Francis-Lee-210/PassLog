import { getDatabase } from "./database.js";

/**
 * 获取用户的通知列表
 * @param {number} userId - 用户ID
 * @param {object} options - 选项
 * @param {number} options.limit - 限制数量
 * @param {number} options.offset - 偏移量
 * @param {boolean} options.unreadOnly - 是否只获取未读
 * @returns {Promise<Array>} 通知列表
 */
export async function getUserNotifications(userId, { limit = 20, offset = 0, unreadOnly = false } = {}) {
  const db = await getDatabase();
  
  let sql = `
    SELECT n.*, u.username, u.profile_pic_url
    FROM notifications n
    LEFT JOIN users u ON n.sender_id = u.user_id
    WHERE n.recipient_id = ?
  `;
  
  const params = [userId];
  
  if (unreadOnly) {
    sql += " AND n.is_read = 0";
  }
  
  sql += " ORDER BY n.created_at DESC LIMIT ? OFFSET ?";
  params.push(limit, offset);
  
  try {
    return await db.all(sql, params);
  } catch (error) {
    console.error("Error fetching user notifications:", error);
    throw new Error("获取通知列表失败");
  }
}

/**
 * 获取用户未读通知数量
 * @param {number} userId - 用户ID
 * @returns {Promise<number>} 未读通知数量
 */
export async function getUnreadNotificationsCount(userId) {
  const db = await getDatabase();
  
  try {
    const result = await db.get(
      "SELECT COUNT(*) as count FROM notifications WHERE recipient_id = ? AND is_read = 0",
      [userId]
    );
    return result.count;
  } catch (error) {
    console.error("Error getting unread notifications count:", error);
    throw new Error("获取未读通知数量失败");
  }
}

/**
 * 标记通知为已读
 * @param {number} notificationId - 通知ID
 * @param {number} userId - 用户ID（用于权限验证）
 * @returns {Promise<void>}
 */
export async function markNotificationAsRead(notificationId, userId) {
  const db = await getDatabase();
  
  try {
    const result = await db.run(
      "UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND recipient_id = ?",
      [notificationId, userId]
    );
    
    if (result.changes === 0) {
      throw new Error("通知不存在或无权限操作");
    }
  } catch (error) {
    console.error("Error marking notification as read:", error);
    throw error;
  }
}

/**
 * 标记所有通知为已读
 * @param {number} userId - 用户ID
 * @returns {Promise<void>}
 */
export async function markAllNotificationsAsRead(userId) {
  const db = await getDatabase();
  
  try {
    await db.run(
      "UPDATE notifications SET is_read = 1 WHERE recipient_id = ?",
      [userId]
    );
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    throw new Error("标记所有通知为已读失败");
  }
}

/**
 * 创建新通知
 * @param {object} notificationData - 通知数据
 * @param {number} notificationData.recipientId - 接收者ID
 * @param {number} notificationData.senderId - 发送者ID
 * @param {string} notificationData.type - 通知类型
 * @param {string} notificationData.content - 通知内容
 * @param {number} notificationData.relatedId - 相关资源ID
 * @returns {Promise<object>} 创建的通知
 */
export async function createNotification({ recipientId, senderId, type, content, relatedId }) {
  const db = await getDatabase();
  
  try {
    const result = await db.run(
      "INSERT INTO notifications (recipient_id, sender_id, type, content, related_id) VALUES (?, ?, ?, ?, ?)",
      [recipientId, senderId, type, content, relatedId]
    );
    
    return {
      notificationId: result.lastID,
      message: "通知创建成功"
    };
  } catch (error) {
    console.error("Error creating notification:", error);
    throw new Error("创建通知失败");
  }
}

/**
 * 删除通知
 * @param {number} notificationId - 通知ID
 * @param {number} userId - 用户ID（用于权限验证）
 * @returns {Promise<void>}
 */
export async function deleteNotification(notificationId, userId) {
  const db = await getDatabase();
  
  try {
    const result = await db.run(
      "DELETE FROM notifications WHERE notification_id = ? AND recipient_id = ?",
      [notificationId, userId]
    );
    
    if (result.changes === 0) {
      throw new Error("通知不存在或无权限操作");
    }
  } catch (error) {
    console.error("Error deleting notification:", error);
    throw error;
  }
}
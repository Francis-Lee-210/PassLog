import { getDatabase, getCurrentTimestamp } from "./database.js";

// 定义通知类型常量
export const NOTIFICATION_TYPES = {
  ARTICLE_LIKE: 'article_like',
  ARTICLE_COMMENT: 'article_comment',
  COMMENT_REPLY: 'comment_reply',
  COMMENT_LIKE: 'comment_like'
};

// 后端到前端的通知类型映射
const FRONTEND_TYPE_MAPPING = {
  [NOTIFICATION_TYPES.ARTICLE_COMMENT]: 'comment',
  [NOTIFICATION_TYPES.COMMENT_REPLY]: 'reply'
};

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
    const notifications = await db.all(sql, params);
    
    // 处理通知数据，获取文章标题等额外信息
    const processedNotifications = await Promise.all(
      notifications.map(async notification => {
        // 使用映射表转换为前端期望的类型
        const frontEndType = FRONTEND_TYPE_MAPPING[notification.type] || notification.type;
        const dbType = notification.type; // 保存数据库中原始类型用于后续处理
        
        // 基础结果对象
        const result = {
          ...notification,
          type: frontEndType,
          // 设置相关类型和ID
          related_type: dbType.includes('article') ? 'article' : 'comment',
          article_id: null,
          comment_id: null,
          article_title: null
        };
        
        // 根据通知类型获取文章标题、相关ID和评论内容
        if (dbType === NOTIFICATION_TYPES.ARTICLE_LIKE) {
          // 文章点赞通知，直接使用related_id作为article_id
          result.article_id = notification.related_id;
          // 查询文章标题
          const article = await db.get("SELECT title FROM articles WHERE article_id = ?", [notification.related_id]);
          if (article) {
            result.article_title = article.title;
          }
        } else if (dbType === NOTIFICATION_TYPES.ARTICLE_COMMENT) {
          // 文章评论通知，获取评论内容和文章信息
          result.article_id = notification.related_id;
          // 查询文章标题
          const article = await db.get("SELECT title FROM articles WHERE article_id = ?", [notification.related_id]);
          if (article) {
            result.article_title = article.title;
          }
          // 从comments表查询最新的评论内容
          const latestComment = await db.get(
            "SELECT content FROM comments WHERE article_id = ? ORDER BY created_at DESC LIMIT 1",
            [notification.related_id]
          );
          if (latestComment) {
            result.content = latestComment.content;
          }
        } else if (dbType === NOTIFICATION_TYPES.COMMENT_REPLY || dbType === NOTIFICATION_TYPES.COMMENT_LIKE) {
          // 评论相关通知，获取评论信息、内容和文章信息
          const comment = await db.get("SELECT article_id, content FROM comments WHERE comment_id = ?", [notification.related_id]);
          if (comment) {
            result.comment_id = notification.related_id;
            result.article_id = comment.article_id;
            result.content = comment.content; // 获取评论内容
            // 查询文章标题
            const article = await db.get("SELECT title FROM articles WHERE article_id = ?", [comment.article_id]);
            if (article) {
              result.article_title = article.title;
            }
          }
        }
        
        // 应用类型映射，将后端类型名称转换为前端期望的名称
        result.type = FRONTEND_TYPE_MAPPING[dbType] || dbType;
        
        return result;
      })
    );
    
    return processedNotifications;
  } catch (error) {
    console.error("Error fetching user notifications:", error);
    throw new Error("Failed to fetch notifications");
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
    throw new Error("Failed to get unread notifications count");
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
      throw new Error("Notification not found or no permission");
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
    throw new Error("Failed to mark all notifications as read");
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
    const now = getCurrentTimestamp();
    const result = await db.run(
      "INSERT INTO notifications (recipient_id, sender_id, type, content, related_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [recipientId, senderId, type, content, relatedId, now]
    );
    
    return {
      notificationId: result.lastID,
      message: "Notification created successfully"
    };
  } catch (error) {
    console.error("Error creating notification:", error);
    throw new Error("Failed to create notification");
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
      throw new Error("Notification not found or no permission");
    }
  } catch (error) {
    console.error("Error deleting notification:", error);
    throw error;
  }
}
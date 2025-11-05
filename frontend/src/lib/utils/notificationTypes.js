// 通知类型定义和映射工具

// 通知类型常量
export const NOTIFICATION_TYPES = {
  ARTICLE_LIKE: 'article_like',
  ARTICLE_COMMENT: 'comment', // 前端使用的名称
  COMMENT_REPLY: 'reply', // 前端使用的名称
  COMMENT_LIKE: 'comment_like'
};

// 通知类型到英文描述的映射
export const NOTIFICATION_TYPE_TEXT_MAP = {
  [NOTIFICATION_TYPES.ARTICLE_LIKE]: 'liked your article',
  [NOTIFICATION_TYPES.ARTICLE_COMMENT]: 'commented on your article',
  [NOTIFICATION_TYPES.COMMENT_REPLY]: 'replied to your comment',
  [NOTIFICATION_TYPES.COMMENT_LIKE]: 'liked your comment'
};

// 通知类型到图标的映射
export const NOTIFICATION_TYPE_ICON_MAP = {
  [NOTIFICATION_TYPES.ARTICLE_LIKE]: '❤️',
  [NOTIFICATION_TYPES.ARTICLE_COMMENT]: '💬',
  [NOTIFICATION_TYPES.COMMENT_REPLY]: '↩️',
  [NOTIFICATION_TYPES.COMMENT_LIKE]: '👍'
};

/**
 * 获取通知类型的英文描述
 * @param {string} type - 通知类型
 * @returns {string} 英文描述
 */
export function getNotificationTypeText(type) {
  return NOTIFICATION_TYPE_TEXT_MAP[type] || type || 'Unknown notification';
}

/**
 * 获取通知类型的图标
 * @param {string} type - 通知类型
 * @returns {string} 图标
 */
export function getNotificationIcon(type) {
  return NOTIFICATION_TYPE_ICON_MAP[type] || '🔔';
}
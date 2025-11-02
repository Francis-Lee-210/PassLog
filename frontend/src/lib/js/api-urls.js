// API URL 集中配置（新增：articles、comments、likes、notifications）
import { PUBLIC_API_BASE_URL } from '$env/static/public';
const API = PUBLIC_API_BASE_URL || 'http://localhost:3000/api';

const urls = {
  auth: {
    register: `${API}/register`,
    login: `${API}/login`,
  },
  users: {
    checkUsername: (u) => `${API}/users/check-username?username=${encodeURIComponent(u)}`,
    uploadProfilePic: `${API}/users/me/profile-pic`,
    currentUser: `${API}/users/me`,
    updateProfile: `${API}/users/me`
  },

  // 新增：文章/评论/点赞模块
  articles: {
    list: ({ q = '', sortBy = 'date', my = false } = {}) =>
      `${API}/articles?q=${encodeURIComponent(q)}&sortBy=${encodeURIComponent(sortBy)}&my=${my ? 'true' : 'false'}`,
    detail: (id) => `${API}/articles/${id}`,
    create: `${API}/articles`,
    update: (id) => `${API}/articles/${id}`,
    remove: (id) => `${API}/articles/${id}`,
  },
  comments: {
    list: (articleId) => `${API}/articles/${articleId}/comments`,
    create: (articleId) => `${API}/articles/${articleId}/comments`,
    remove: (id) => `${API}/articles/comments/${id}`,
    like: (commentId) => `${API}/articles/comments/${commentId}/like`,
    unlike: (commentId) => `${API}/articles/comments/${commentId}/like`,
  },
  likes: {
    like: (id) => `${API}/articles/${id}/like`,
    status: (id) => `${API}/articles/${id}/like`,
  },
  // Sprint 2 新增：通知模块
  notifications: {
    list: `${API}/notifications`,
    unreadCount: `${API}/notifications/unread-count`,
    markRead: (id) => `${API}/notifications/${id}/read`,
    markAllRead: `${API}/notifications/read-all`,
    remove: (id) => `${API}/notifications/${id}`
  }
};

export default urls;
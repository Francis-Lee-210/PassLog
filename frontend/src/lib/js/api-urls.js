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
    updateProfile: `${API}/users/me`,
    deleteAccount: `${API}/users/me`,
    getUserById: (id) => `${API}/users/${id}`,
    getUserInteractions: (id) => `${API}/users/${id}/interactions`
  },

  // 新增：文章/评论/点赞模块
  articles: {
    list: ({ q = '', sortBy = 'date', my = false, limit = 100, offset = 0 } = {}) =>
      `${API}/articles?q=${encodeURIComponent(q)}&sortBy=${encodeURIComponent(sortBy)}&my=${my ? 'true' : 'false'}&limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`,
    detail: (id) => `${API}/articles/${id}`,
    create: `${API}/articles`,
    update: (id) => `${API}/articles/${id}`,
    remove: (id) => `${API}/articles/${id}`,
    getTags: (id) => `/api/articles/${encodeURIComponent(id)}/tags`,
    setTags: (id) => `/api/articles/${encodeURIComponent(id)}/tags`,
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
    remove: (id) => `${API}/notifications/${id}`,
  },
  // 新增：统一图片上传（保存到静态可访问目录）
  upload: {
    image: `${API}/upload/image`
  },
  // 新增：草稿箱接口
  drafts: {
    list: ({ limit = 20, offset = 0 } = {}) =>
      `${API}/drafts?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`,
    detail: (id) => `${API}/drafts/${id}`,
    save: `${API}/drafts`,           // POST 保存草稿
    update: (id) => `${API}/drafts/${id}`, // PUT 更新草稿
    publish: (id) => `${API}/drafts/${id}/publish`,
    remove: (id) => `${API}/drafts/${id}`,
  },
  favorites: {
    add: (id) => `${API}/favorites/articles/${id}`,
    remove: (id) => `${API}/favorites/articles/${id}`,
    status: (id) => `${API}/favorites/articles/${id}/status`,
    my: ({ sortBy = 'date', limit = 10, offset = 0 } = {}) =>
      `${API}/favorites/my?sortBy=${encodeURIComponent(sortBy)}&limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`,
    count: (id) => `${API}/favorites/articles/${id}/count`
  },
  // 新增：tags标签
  tags: {
    list: `${API}/tags`,
    articleTags: (articleId) => `${API}/articles/${articleId}/tags`,
    searchArticles: ({ q = '', tagIds = [], sortBy = 'date', limit = 100, offset = 0 } = {}) =>
      `${API}/tags/articles?q=${encodeURIComponent(q)}&tagIds=${encodeURIComponent(tagIds.join(','))}&sortBy=${encodeURIComponent(sortBy)}&limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`,
    byIdArticles: (id) => `${API}/tags/${id}/articles` // 新增：单标签筛选文章端口
  }
};

export default urls;
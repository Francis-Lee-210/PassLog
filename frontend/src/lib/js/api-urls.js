// API URL 集中配置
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
    currentUser: `${API}/users/me`
  },

// 预留给其他模块（Jessie、Dahlia 会用到）
//   articles: {
//     list: (q, page=1, size=10, sort='createdAt', order='desc') =>
//       `${API}/articles?q=${encodeURIComponent(q||'')}&page=${page}&size=${size}&sort=${sort}&order=${order}`,
//     detail: (id) => `${API}/articles/${id}`,
//     create: `${API}/articles`,
//     update: (id) => `${API}/articles/${id}`,
//     remove: (id) => `${API}/articles/${id}`,
//   },
//   comments: {
//     list: (articleId) => `${API}/articles/${articleId}/comments`,
//     create: (articleId) => `${API}/articles/${articleId}/comments`,
//     remove: (id) => `${API}/comments/${id}`,
//   },
//   likes: {
//     like: (id) => `${API}/articles/${id}/like`,
//     unlike: (id) => `${API}/articles/${id}/like`,
//   }
};

export default urls;
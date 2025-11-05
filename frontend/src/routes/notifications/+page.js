// 通知页面数据预加载
import { makeClient } from '$lib/js/http.js';
import urls from '$lib/js/api-urls.js';
import { redirect } from '@sveltejs/kit';

export async function load({ fetch }) {
  const http = makeClient(fetch);
  
  try {
    // 获取通知列表
    const notifications = await http.get(urls.notifications.list);
    
    // 获取未读通知数量
    const unreadCountResponse = await http.get(urls.notifications.unreadCount);
    const unreadCount = unreadCountResponse.count || 0;
    
    return {
      notifications,
      unreadCount
    };
  } catch (error) {
    // 如果是未授权错误，重定向到登录页面
    if (error.status === 401) {
      throw redirect(302, '/login');
    }
    
    // 其他错误，返回空数据并在页面中处理
    return {
      notifications: [],
      unreadCount: 0,
      error: error.message || 'Failed to get notifications'
    };
  }
}
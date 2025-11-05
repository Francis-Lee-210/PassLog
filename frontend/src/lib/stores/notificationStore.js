import { writable } from 'svelte/store';
import { makeClient } from '$lib/js/http.js';
import urls from '$lib/js/api-urls.js';

const http = makeClient();

// 创建通知状态store
function createNotificationStore() {
  const { subscribe, set, update } = writable({
    notifications: [],
    unreadCount: 0,
    isFetching: false,
    lastFetchTime: null
  });

  return {
    subscribe,

    // 获取通知列表和未读数量
    async fetchNotifications(limit = 5) {
      update(state => ({ ...state, isFetching: true }));

      try {
        // 获取通知列表
        const notifications = await http.get(urls.notifications.list);
        const limitedNotifications = limit > 0 ? notifications.slice(0, limit) : notifications;

        // 获取未读数量
        const unreadCountResponse = await http.get(urls.notifications.unreadCount);
        const unreadCount = unreadCountResponse.count || 0;

        update(state => ({
          ...state,
          notifications: limitedNotifications,
          unreadCount,
          isFetching: false,
          lastFetchTime: Date.now()
        }));

        return { notifications: limitedNotifications, unreadCount };
      } catch (err) {
        console.warn('Failed to fetch notifications:', err);
        update(state => ({ ...state, isFetching: false }));
        throw err;
      }
    },

    // 标记单个通知为已读
    async markAsRead(notificationId) {
      try {
        await http.put(urls.notifications.markRead(notificationId));

        update(state => {
          const notification = state.notifications.find(n => n.notification_id === notificationId);
          if (!notification || notification.is_read) {
            return state;
          }

          const updatedNotifications = state.notifications.map(n =>
            n.notification_id === notificationId ? { ...n, is_read: true } : n
          );
          const unreadCount = Math.max(0, state.unreadCount - 1);

          return {
            ...state,
            notifications: updatedNotifications,
            unreadCount
          };
        });
      } catch (err) {
        console.warn('Failed to mark as read:', err);
        throw err;
      }
    },

    // 标记所有通知为已读
    async markAllAsRead() {
      try {
        await http.put(urls.notifications.markAllRead);

        update(state => ({
          ...state,
          notifications: state.notifications.map(n => ({ ...n, is_read: true })),
          unreadCount: 0
        }));
      } catch (err) {
        console.warn('Failed to mark all as read:', err);
        throw err;
      }
    },

    // 删除通知
    async deleteNotification(notificationId) {
      try {
        await http.del(urls.notifications.remove(notificationId));

        update(state => {
          const notification = state.notifications.find(n => n.notification_id === notificationId);
          const unreadCount = notification && !notification.is_read
            ? Math.max(0, state.unreadCount - 1)
            : state.unreadCount;

          return {
            ...state,
            notifications: state.notifications.filter(n => n.notification_id !== notificationId),
            unreadCount
          };
        });
      } catch (err) {
        console.warn('Failed to delete notification:', err);
        throw err;
      }
    },

    // 重置store
    reset() {
      set({
        notifications: [],
        unreadCount: 0,
        isFetching: false,
        lastFetchTime: null
      });
    }
  };
}

// 导出单例store实例
export const notificationStore = createNotificationStore();

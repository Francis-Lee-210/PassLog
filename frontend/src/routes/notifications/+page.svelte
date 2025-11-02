<!-- 
  页面名称：通知页面
  功能说明：展示用户的所有通知，支持标记已读和删除操作
  作者：开发者名字
  协作说明：UI开发人员请只修改HTML结构和CSS样式部分，保留script中的交互逻辑
  重要提示：修改时请保留所有class名称，仅调整样式属性
-->

<script>
  import { onMount } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import Navigation from '$lib/components/Navigation.svelte';
  import { goto } from '$app/navigation';
  // 导入共享的通知类型定义
  import { getNotificationTypeText, getNotificationIcon } from '$lib/utils/notificationTypes.js';
  
  // 接收预加载的数据
  export let data;
  
  const http = makeClient();
  
  // 初始化本地状态
  let notifications = [];
  let unreadCount = 0;
  let error = '';
  let isRefreshing = false;
  let isMarkingAllRead = false;
  let isDeletingNotification = false;
  
  // 组件挂载时初始化数据
  onMount(() => {
    if (data) {
      notifications = data.notifications || [];
      unreadCount = data.unreadCount || 0;
      error = data.error || '';
    }
  });
  
  // 标记通知为已读
  async function markAsRead(notificationId) {
    try {
      await http.put(urls.notifications.markRead(notificationId));
      // 更新本地状态
      const notification = notifications.find(n => n.notification_id === notificationId);
      if (notification) {
        notification.is_read = true;
        unreadCount = Math.max(0, unreadCount - 1);
      }
    } catch (err) {
      console.error('标记已读失败:', err);
      error = '标记已读失败';
    }
  }
  
  // 标记所有通知为已读
  async function markAllAsRead() {
    isMarkingAllRead = true;
    try {
      await http.put(urls.notifications.markAllRead);
      // 更新本地状态
      notifications.forEach(notification => {
        notification.is_read = true;
      });
      unreadCount = 0;
      error = '';
    } catch (err) {
      console.error('标记全部已读失败:', err);
      error = '标记全部已读失败';
    } finally {
      isMarkingAllRead = false;
    }
  }
  
  // 删除通知
  async function deleteNotification(notificationId, event) {
    if (isDeletingNotification) return;
    isDeletingNotification = true;
    try {
      await http.del(urls.notifications.remove(notificationId));
      // 从列表中移除
      const notification = notifications.find(n => n.notification_id === notificationId);
      if (notification && !notification.is_read) {
        unreadCount = Math.max(0, unreadCount - 1);
      }
      notifications = notifications.filter(n => n.notification_id !== notificationId);
      error = '';
    } catch (err) {
      console.error('删除通知失败:', err);
      error = '删除通知失败';
    } finally {
      isDeletingNotification = false;
    }
  }
  
  // 刷新通知列表
  async function refreshNotifications() {
    isRefreshing = true;
    try {
      const response = await http.get(urls.notifications.list);
      notifications = response || [];
      
      const unreadCountResponse = await http.get(urls.notifications.unreadCount);
      unreadCount = unreadCountResponse.count || 0;
      
      error = '';
    } catch (err) {
      console.error('刷新通知失败:', err);
      error = err.message || '刷新失败';
    } finally {
      isRefreshing = false;
    }
  }
  
  // 跳转到相关文章或评论
  function navigateToRelated(notification) {
    if (!notification.is_read) {
      markAsRead(notification.notification_id);
    }
    
    if (notification.related_type === 'article' || notification.type === 'article_like') {
      goto(`/articles/${notification.related_id || notification.article_id}`);
    } else if (notification.related_type === 'comment') {
      goto(`/articles/${notification.article_id}#comment-${notification.related_id}`);
    } else if (notification.type === 'reply' && notification.comment_id) {
      goto(`/articles/${notification.article_id}#comment-${notification.comment_id}`);
    } else if (notification.type === 'comment_like' && notification.comment_id) {
      goto(`/articles/${notification.article_id}#comment-${notification.comment_id}`);
    }
  }
  
  // 格式化时间显示
  function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMs = now - date;
    const diffInMins = Math.floor(diffInMs / 60000);
    const diffInHours = Math.floor(diffInMs / 3600000);
    const diffInDays = Math.floor(diffInMs / 86400000);
    
    if (diffInMins < 1) return '刚刚';
    if (diffInMins < 60) return `${diffInMins}分钟前`;
    if (diffInHours < 24) return `${diffInHours}小时前`;
    if (diffInDays < 30) return `${diffInDays}天前`;
    
    return date.toLocaleDateString();
  }
</script>

<Navigation />

<div class="notification-page container">
  <div class="page-header">
    <h1>我的通知 {unreadCount > 0 ? `(${unreadCount})` : ''}</h1>
    <div class="header-actions">
      <button 
        class="refresh-btn" 
        on:click={refreshNotifications} 
        disabled={isRefreshing}
        aria-label="刷新通知列表"
      >
        {isRefreshing ? '刷新中...' : '刷新'}
      </button>
      <button 
        class="mark-all-read-btn" 
        on:click={markAllAsRead}
        disabled={unreadCount === 0 || isMarkingAllRead}
        aria-label="标记所有通知为已读"
      >
        {isMarkingAllRead ? '处理中...' : '全部标记为已读'}
      </button>
    </div>
  </div>
  
  {#if error}
    <div class="error-message">
      <p>{error}</p>
      <button on:click={() => error = ''} aria-label="关闭错误信息">关闭</button>
    </div>
  {:else if notifications.length === 0 && !isRefreshing}
    <div class="empty-state">
      <div class="empty-icon">🔔</div>
      <p>暂无通知</p>
      <p class="empty-hint">当有人点赞、评论或回复你时，这里会显示通知</p>
    </div>
  {:else}
    <div class="notification-list">
      {#each notifications as notification}
        <div 
          class={`notification-item ${notification.is_read ? 'read' : 'unread'}`}
          role="button"
          tabindex="0"
          on:keydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigateToRelated(notification);
            }
          }}
        >
          <div class="notification-icon">
            {getNotificationIcon(notification.type)}
          </div>
          
          <div 
            class="notification-content"
            on:click={() => navigateToRelated(notification)}
          >
            <div class="notification-header">
              <span class="user-name">{notification.username || '未知用户'}</span>
              <span class="notification-type">{getNotificationTypeText(notification.type)}</span>
              {#if notification.article_title}
                <span class="article-title">{notification.article_title}</span>
              {/if}
            </div>
            {#if notification.type === 'comment' || notification.type === 'reply'}
              {#if notification.content}
                <span class="notification-preview">"{notification.content.substring(0, 50)}{notification.content.length > 50 ? '...' : ''}"</span>
              {/if}
            {/if}
            <div class="notification-meta">
              <span class="notification-time">{formatTime(notification.created_at)}</span>
            </div>
          </div>
          
          <div class="notification-actions">
            {#if !notification.is_read}
              <button 
                class="mark-read-btn"
                on:click|stopPropagation={() => markAsRead(notification.notification_id)}
                aria-label="标记为已读"
              >
                标记已读
              </button>
            {/if}
            <button 
              class="delete-btn"
              on:click|stopPropagation={(e) => deleteNotification(notification.notification_id, e)}
              disabled={isDeletingNotification}
              aria-label="删除通知"
            >
              {isDeletingNotification ? '删除中...' : '删除'}
            </button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .notification-page {
    padding: 20px;
    max-width: 1200px;
    margin: 0 auto;
  }
  
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 1px solid #eee;
    flex-wrap: wrap;
    gap: 15px;
  }
  
  .page-header h1 {
    margin: 0;
    font-size: 24px;
    color: #333;
  }
  
  .header-actions {
    display: flex;
    gap: 10px;
  }
  
  .refresh-btn {
    padding: 8px 16px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }
  
  .refresh-btn:hover:not(:disabled) {
    background-color: #45a049;
  }
  
  .refresh-btn:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
  
  .mark-all-read-btn {
    padding: 8px 16px;
    background-color: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }
  
  .mark-all-read-btn:hover:not(:disabled) {
    background-color: #1976D2;
  }
  
  .mark-all-read-btn:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
  
  .error-message {
    text-align: center;
    padding: 20px;
    background-color: #ffebee;
    color: #d32f2f;
    border-radius: 4px;
    margin-bottom: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .error-message p {
    margin: 0;
    flex: 1;
    text-align: left;
  }
  
  .error-message button {
    background: none;
    border: 1px solid #d32f2f;
    color: #d32f2f;
    padding: 4px 12px;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .empty-state {
    text-align: center;
    padding: 60px 20px;
    color: #999;
  }
  
  .empty-icon {
    font-size: 48px;
    margin-bottom: 16px;
  }
  
  .empty-hint {
    font-size: 14px;
    color: #bbb;
  }
  
  .notification-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  
  .notification-item {
    padding: 15px;
    border: 1px solid #ddd;
    border-radius: 8px;
    display: flex;
    align-items: flex-start;
    gap: 15px;
    transition: all 0.3s ease;
  }
  
  .notification-item:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
  
  .notification-item.unread {
    background-color: #e3f2fd;
    border-left: 4px solid #2196F3;
  }
  
  .notification-item.read {
    background-color: #f9f9f9;
  }
  
  .notification-icon {
    font-size: 24px;
    flex-shrink: 0;
    margin-top: 2px;
  }
  
  .notification-content {
    flex: 1;
    cursor: pointer;
  }
  
  .notification-header {
    margin-bottom: 8px;
    line-height: 1.4;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
  }
  
  .user-name, .article-title {
    font-weight: bold;
    color: #333;
  }
  
  .notification-type {
    color: #666;
  }

  .notification-preview {
    color: #666;
    font-size: 0.9em;
    font-style: italic;
    white-space: normal;
    word-wrap: break-word;
    line-height: 1.3;
    max-width: 100%;
    margin-top: 5px;
    display: block;
  }
  
  .notification-meta {
    font-size: 0.85em;
    color: #999;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }
  
  .related-article {
    color: #666;
    font-style: italic;
  }
  
  .notification-actions {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
    align-items: flex-start;
  }
  
  .mark-read-btn, .delete-btn {
    padding: 4px 8px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.85em;
    transition: background-color 0.2s ease;
  }
  
  .mark-read-btn {
    background-color: #2196F3;
    color: white;
  }
  
  .mark-read-btn:hover {
    background-color: #1976D2;
  }
  
  .delete-btn {
    background-color: #f44336;
    color: white;
  }
  
  .delete-btn:hover:not(:disabled) {
    background-color: #d32f2f;
  }
  
  .delete-btn:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
  
  /* 响应式设计 */
  @media (max-width: 768px) {
    .notification-page {
      padding: 15px;
    }
    
    .page-header {
      flex-direction: column;
      align-items: stretch;
    }
    
    .header-actions {
      justify-content: space-between;
    }
    
    .notification-item {
      flex-direction: column;
      align-items: stretch;
    }
    
    .notification-actions {
      justify-content: flex-end;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid #eee;
    }
    
    .notification-header {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
    }
    
    .notification-meta {
      flex-direction: column;
      gap: 4px;
      align-items: flex-start;
    }
  }
</style>
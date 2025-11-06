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
      if (notification && !notification.is_read) {
        notification.is_read = true;
        unreadCount = Math.max(0, unreadCount - 1);
        // 触发响应式更新
        notifications = [...notifications];
      }
    } catch (err) {
      console.error('Failed to mark as read:', err);
      error = 'Failed to mark as read';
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
      console.error('Failed to mark all as read:', err);
      error = 'Failed to mark all as read';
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
      console.error('Failed to delete notification:', err);
      error = 'Failed to delete notification';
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
      console.error('Failed to refresh notifications:', err);
      error = err.message || 'Refresh failed';
    } finally {
      isRefreshing = false;
    }
  }
  
  // 跳转到相关文章或评论
  function navigateToRelated(notification) {
    if (!notification.is_read) {
      markAsRead(notification.notification_id);
    }

    // 跳转到ArticleDetailPage
    if (notification.article_id) {
      goto(`/ArticleDetails?id=${notification.article_id}`);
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

    if (diffInMins < 1) return 'Just now';
    if (diffInMins < 60) return `${diffInMins} min ago`;
    if (diffInHours < 24) return `${diffInHours} hr ago`;
    if (diffInDays < 30) return `${diffInDays} d ago`;

    return date.toLocaleDateString();
  }
</script>

<div class="notification-page-wrapper">
  <div class="notification-page container">
    <div class="page-header">
      <h1>My Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}</h1>
      <div class="header-actions">
        <button
          class="refresh-btn"
          on:click={refreshNotifications}
          disabled={isRefreshing}
          aria-label="Refresh notifications"
        >
          <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
        <button
          class="mark-all-read-btn"
          on:click={markAllAsRead}
          disabled={unreadCount === 0 || isMarkingAllRead}
          aria-label="Mark all as read"
        >
          <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          {isMarkingAllRead ? 'Processing...' : 'Mark All Read'}
        </button>
      </div>
    </div>

    {#if error}
      <div class="error-message">
        <svg class="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
        <p>{error}</p>
        <button on:click={() => error = ''} aria-label="Close error message">Close</button>
      </div>
    {:else if notifications.length === 0 && !isRefreshing}
      <div class="empty-state">
        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
        <p class="empty-title">No Notifications</p>
        <p class="empty-hint">When someone likes, comments or replies to you, notifications will appear here</p>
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
            <div class="notification-icon-wrapper">
              <svg class="notification-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                {#if notification.type === 'article_like' || notification.type === 'comment_like'}
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                {:else if notification.type === 'comment' || notification.type === 'reply'}
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                {:else}
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                {/if}
              </svg>
            </div>

            <div
              class="notification-content"
              on:click={() => navigateToRelated(notification)}
            >
              <div class="notification-header">
                <span class="user-name">{notification.username || 'Unknown user'}</span>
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
                  aria-label="Mark as read"
                >
                  Mark Read
                </button>
              {/if}
              <button
                class="delete-btn"
                on:click|stopPropagation={(e) => deleteNotification(notification.notification_id, e)}
                disabled={isDeletingNotification}
                aria-label="Delete notification"
              >
                {isDeletingNotification ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  /* Neobrutalism Style - Match Other Pages */
  .notification-page-wrapper {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    width: 100%;
    min-height: 100vh;
    background: linear-gradient(135deg, var(--login-button-purple, #644dff) 0%, var(--signup-button-red, #ef4444) 100%);
    overflow-y: auto;
    padding: calc(80px + 2em) 1em 2em 1em;
    box-sizing: border-box;
  }

  .notification-page {
    max-width: 900px;
    margin: 0 auto;
    animation: slideInFromTop 0.6s ease-out;
  }

  @keyframes slideInFromTop {
    from {
      opacity: 0;
      transform: translateY(-2em);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .page-header {
    background-color: var(--paper-white, #fff);
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    padding: 1.5em 2em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black, #212121);
    margin-bottom: 2em;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 1.5em;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .page-header:hover {
    transform: translateY(-0.2em);
    box-shadow: 0.6em 0.6em 0 var(--ink-black, #212121);
  }

  .page-header h1 {
    margin: 0;
    font-size: 2em;
    font-weight: 700;
    color: var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .header-actions {
    display: flex;
    gap: 1em;
    flex-wrap: wrap;
  }

  .refresh-btn,
  .mark-all-read-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.5em;
    padding: 0.75em 1.5em;
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    cursor: pointer;
    font-weight: 700;
    font-size: 0.9em;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    transition: all 0.1s ease;
    box-shadow: 0.2em 0.2em 0 var(--ink-black, #212121);
  }

  .refresh-btn {
    background-color: var(--primary-yellow, #ffd93d);
    color: var(--ink-black, #212121);
  }

  .refresh-btn:hover:not(:disabled) {
    background-color: var(--accent-blue, #3498db);
    color: var(--paper-white, #fff);
    transform: translateY(-2px);
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
  }

  .refresh-btn:active:not(:disabled) {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  .refresh-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .mark-all-read-btn {
    background-color: var(--accent-blue, #3498db);
    color: var(--paper-white, #fff);
  }

  .mark-all-read-btn:hover:not(:disabled) {
    background-color: var(--accent-red, #ef4444);
    transform: translateY(-2px);
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
  }

  .mark-all-read-btn:active:not(:disabled) {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  .mark-all-read-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn-icon {
    width: 1.2em;
    height: 1.2em;
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* Error Message */
  .error-message {
    background-color: #ffebee;
    border: var(--border-stroke, 0.15em) solid var(--accent-red, #ef4444);
    border-radius: 0.5em;
    padding: 1.5em;
    margin-bottom: 2em;
    box-shadow: 0.3em 0.3em 0 var(--accent-red, #ef4444);
    display: flex;
    align-items: center;
    gap: 1em;
  }

  .error-icon {
    width: 1.5em;
    height: 1.5em;
    stroke: var(--accent-red, #ef4444);
    stroke-width: 2.5;
    flex-shrink: 0;
  }

  .error-message p {
    margin: 0;
    flex: 1;
    color: #c62828;
    font-weight: 600;
  }

  .error-message button {
    background: var(--paper-white, #fff);
    border: var(--border-stroke, 0.1em) solid var(--accent-red, #ef4444);
    color: var(--accent-red, #ef4444);
    padding: 0.5em 1em;
    border-radius: 0.3em;
    cursor: pointer;
    font-weight: 700;
    transition: all 0.1s ease;
    box-shadow: 0.1em 0.1em 0 var(--accent-red, #ef4444);
  }

  .error-message button:hover {
    background: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
    transform: translateY(-1px);
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
  }

  /* Empty State */
  .empty-state {
    background-color: var(--paper-white, #fff);
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    padding: 4em 2em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black, #212121);
    text-align: center;
  }

  .empty-icon {
    width: 4em;
    height: 4em;
    stroke: var(--ink-black, #212121);
    stroke-width: 2;
    margin: 0 auto 1.5em;
  }

  .empty-title {
    font-size: 1.5em;
    font-weight: 700;
    color: var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    margin: 0 0 0.5em 0;
  }

  .empty-hint {
    font-size: 1em;
    color: #6b7280;
    margin: 0;
  }

  /* Notification List */
  .notification-list {
    display: flex;
    flex-direction: column;
    gap: 1.5em;
  }

  .notification-item {
    background-color: var(--paper-white, #fff);
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    padding: 1.5em;
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
    display: flex;
    align-items: flex-start;
    gap: 1.5em;
    transition: all 0.2s ease;
  }

  .notification-item:hover {
    transform: translateY(-0.2em);
    box-shadow: 0.4em 0.4em 0 var(--ink-black, #212121);
  }

  /* Red Background for Unread Items */
  .notification-item.unread {
    background-color: #ffebee;
    border-left: 0.5em solid var(--accent-red, #ef4444);
  }

  .notification-item.read {
    background-color: var(--paper-white, #fff);
  }

  .notification-icon-wrapper {
    width: 3em;
    height: 3em;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
    flex-shrink: 0;
    background-color: var(--primary-yellow, #ffd93d);
  }

  .notification-svg-icon {
    width: 1.5em;
    height: 1.5em;
    stroke: var(--ink-black, #212121);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
  }

  .notification-content {
    flex: 1;
    cursor: pointer;
    min-width: 0;
  }

  .notification-header {
    margin-bottom: 0.75em;
    line-height: 1.4;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5em;
  }

  .user-name,
  .article-title {
    font-weight: 700;
    color: var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .notification-type {
    color: #6b7280;
    font-weight: 600;
  }

  .notification-preview {
    color: #6b7280;
    font-size: 0.9em;
    font-style: italic;
    display: block;
    margin: 0.5em 0;
    line-height: 1.4;
  }

  .notification-meta {
    font-size: 0.85em;
    color: #9ca3af;
    display: flex;
    gap: 1em;
    align-items: center;
    font-weight: 600;
  }

  .notification-actions {
    display: flex;
    gap: 0.75em;
    flex-shrink: 0;
    flex-wrap: wrap;
  }

  .mark-read-btn,
  .delete-btn {
    padding: 0.6em 1em;
    border: var(--border-stroke, 0.1em) solid var(--ink-black, #212121);
    border-radius: 0.3em;
    cursor: pointer;
    font-size: 0.85em;
    font-weight: 700;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    transition: all 0.1s ease;
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
  }

  .mark-read-btn {
    background-color: var(--accent-blue, #3498db);
    color: var(--paper-white, #fff);
  }

  .mark-read-btn:hover {
    background-color: var(--primary-yellow, #ffd93d);
    color: var(--ink-black, #212121);
    transform: translateY(-2px);
    box-shadow: 0.2em 0.2em 0 var(--ink-black, #212121);
  }

  .mark-read-btn:active {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  .delete-btn {
    background-color: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
  }

  .delete-btn:hover:not(:disabled) {
    background-color: #dc2626;
    transform: translateY(-2px);
    box-shadow: 0.2em 0.2em 0 var(--ink-black, #212121);
  }

  .delete-btn:active:not(:disabled) {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  .delete-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Responsive Design */

  /* Large tablets and small desktops (1024px and below) */
  @media (max-width: 1024px) {
    .notification-page {
      max-width: 800px;
    }

    .page-header h1 {
      font-size: 1.8em;
    }

    .notification-item {
      padding: 1.25em;
      gap: 1.25em;
    }
  }

  /* Tablets and medium screens (768px and below) */
  @media (max-width: 768px) {
    .notification-page-wrapper {
      padding: calc(80px + 1em) 0.75em 1em 0.75em;
    }

    .notification-page {
      max-width: 100%;
    }

    .page-header {
      padding: 1.5em;
      flex-direction: column;
      align-items: stretch;
      gap: 1em;
    }

    .page-header h1 {
      font-size: 1.6em;
      text-align: center;
    }

    .header-actions {
      width: 100%;
      justify-content: stretch;
      gap: 0.75em;
    }

    .refresh-btn,
    .mark-all-read-btn {
      flex: 1;
      justify-content: center;
      padding: 0.75em 1em;
      font-size: 0.85em;
    }

    .notification-item {
      flex-direction: row;
      flex-wrap: wrap;
      padding: 1.25em;
      gap: 1em;
    }

    .notification-icon-wrapper {
      width: 2.5em;
      height: 2.5em;
    }

    .notification-svg-icon {
      width: 1.25em;
      height: 1.25em;
    }

    .notification-content {
      flex: 1;
      min-width: calc(100% - 3.5em);
    }

    .notification-header {
      font-size: 0.95em;
    }

    .notification-actions {
      width: 100%;
      margin-top: 0.75em;
      padding-top: 0.75em;
      border-top: var(--border-stroke, 0.1em) solid #e5e7eb;
      gap: 0.5em;
    }

    .mark-read-btn,
    .delete-btn {
      flex: 1;
      justify-content: center;
      font-size: 0.8em;
      padding: 0.6em 0.8em;
    }

    .empty-state {
      padding: 3em 1.5em;
    }

    .empty-icon {
      width: 3em;
      height: 3em;
    }

    .empty-title {
      font-size: 1.3em;
    }

    .empty-hint {
      font-size: 0.9em;
    }
  }

  /* Small tablets and large phones (640px and below) */
  @media (max-width: 640px) {
    .notification-page-wrapper {
      padding: calc(70px + 0.75em) 0.6em 0.75em 0.6em;
    }

    .page-header {
      padding: 1.25em;
      box-shadow: 0.4em 0.4em 0 var(--ink-black, #212121);
    }

    .page-header h1 {
      font-size: 1.4em;
    }

    .refresh-btn,
    .mark-all-read-btn {
      font-size: 0.8em;
      padding: 0.7em 0.9em;
      gap: 0.4em;
    }

    .btn-icon {
      width: 1em;
      height: 1em;
    }

    .notification-list {
      gap: 1em;
    }

    .notification-item {
      padding: 1em;
      box-shadow: 0.25em 0.25em 0 var(--ink-black, #212121);
    }

    .notification-item:hover {
      box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
    }

    .notification-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.3em;
    }

    .user-name,
    .article-title {
      font-size: 0.95em;
    }

    .notification-type {
      font-size: 0.9em;
    }

    .notification-preview {
      font-size: 0.85em;
    }

    .error-message {
      padding: 1em;
      flex-direction: column;
      text-align: center;
    }
  }

  /* Mobile phones (480px and below) */
  @media (max-width: 480px) {
    .notification-page-wrapper {
      padding: calc(60px + 0.5em) 0.5em 0.5em 0.5em;
    }

    .page-header {
      padding: 1em;
      box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
      gap: 0.75em;
    }

    .page-header h1 {
      font-size: 1.25em;
      letter-spacing: 0.03em;
    }

    .header-actions {
      flex-direction: column;
      gap: 0.5em;
    }

    .refresh-btn,
    .mark-all-read-btn {
      width: 100%;
      font-size: 0.75em;
      padding: 0.7em 1em;
    }

    .btn-icon {
      width: 0.9em;
      height: 0.9em;
    }

    .notification-list {
      gap: 0.75em;
    }

    .notification-item {
      padding: 0.9em;
      gap: 0.75em;
      box-shadow: 0.2em 0.2em 0 var(--ink-black, #212121);
    }

    .notification-item:hover {
      transform: translateY(-0.1em);
      box-shadow: 0.25em 0.25em 0 var(--ink-black, #212121);
    }

    .notification-icon-wrapper {
      width: 2.2em;
      height: 2.2em;
      box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
    }

    .notification-svg-icon {
      width: 1.1em;
      height: 1.1em;
    }

    .notification-content {
      min-width: calc(100% - 3em);
    }

    .notification-header {
      font-size: 0.9em;
      gap: 0.25em;
    }

    .user-name,
    .article-title {
      font-size: 0.9em;
    }

    .notification-type {
      font-size: 0.85em;
    }

    .notification-preview {
      font-size: 0.8em;
      margin: 0.4em 0;
    }

    .notification-meta {
      font-size: 0.8em;
    }

    .notification-actions {
      flex-direction: column;
      gap: 0.5em;
      margin-top: 0.5em;
      padding-top: 0.5em;
    }

    .mark-read-btn,
    .delete-btn {
      width: 100%;
      font-size: 0.75em;
      padding: 0.7em 1em;
      box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
    }

    .mark-read-btn:hover,
    .delete-btn:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
    }

    .empty-state {
      padding: 2em 1em;
      box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
    }

    .empty-icon {
      width: 2.5em;
      height: 2.5em;
      margin-bottom: 1em;
    }

    .empty-title {
      font-size: 1.2em;
    }

    .empty-hint {
      font-size: 0.85em;
      line-height: 1.4;
    }

    .error-message {
      padding: 0.9em;
      gap: 0.75em;
      box-shadow: 0.2em 0.2em 0 var(--accent-red, #ef4444);
    }

    .error-icon {
      width: 1.2em;
      height: 1.2em;
    }

    .error-message p {
      font-size: 0.9em;
    }

    .error-message button {
      font-size: 0.85em;
      padding: 0.5em 0.9em;
    }
  }

  /* Very small phones (360px and below) */
  @media (max-width: 360px) {
    .notification-page-wrapper {
      padding: calc(60px + 0.4em) 0.4em 0.4em 0.4em;
    }

    .page-header h1 {
      font-size: 1.1em;
    }

    .refresh-btn,
    .mark-all-read-btn {
      font-size: 0.7em;
      padding: 0.65em 0.8em;
    }

    .notification-item {
      padding: 0.75em;
    }

    .notification-icon-wrapper {
      width: 2em;
      height: 2em;
    }

    .notification-svg-icon {
      width: 1em;
      height: 1em;
    }

    .notification-header {
      font-size: 0.85em;
    }

    .user-name,
    .article-title {
      font-size: 0.85em;
    }

    .notification-type {
      font-size: 0.8em;
    }

    .mark-read-btn,
    .delete-btn {
      font-size: 0.7em;
      padding: 0.65em 0.8em;
    }
  }
</style>
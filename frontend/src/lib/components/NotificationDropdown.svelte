<!-- 
  组件名称：通知下拉组件
  功能说明：在导航栏中显示通知图标和未读数量，点击展开通知列表
  作者：开发者名字
  协作说明：UI开发人员请只修改HTML结构和CSS样式部分，保留script中的交互逻辑
  重要提示：修改时请保留所有class名称，仅调整样式属性
-->

<script>
  import { onMount, onDestroy } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { goto } from '$app/navigation';
  // 导入共享的通知类型定义
  import { getNotificationTypeText, getNotificationIcon } from '$lib/utils/notificationTypes.js';
  
  const http = makeClient();
  
  let isOpen = false;
  let notifications = [];
  let unreadCount = 0;
  let isFetching = false;
  let isMarkingAllRead = false;
  
  // 切换下拉菜单显示状态
  function toggleDropdown() {
    isOpen = !isOpen;
    if (isOpen) {
      fetchNotifications();
      // 使用setTimeout确保DOM已经更新
      setTimeout(() => {
        adjustDropdownPosition();
      }, 10);
    }
  }
  
  // 调整下拉菜单位置，确保不超出可视区域
  function adjustDropdownPosition() {
    const dropdown = document.querySelector('.notification-dropdown');
    if (!dropdown) return;
    
    const rect = dropdown.getBoundingClientRect();
    const windowWidth = window.innerWidth;
    
    // 检查菜单是否超出左边界
    if (rect.left < 0) {
      // 计算需要向右移动的距离
      const adjustAmount = -rect.left;
      dropdown.style.setProperty('--dropdown-adjust', `${adjustAmount}px`);
    } else {
      // 重置位置调整
      dropdown.style.setProperty('--dropdown-adjust', '0');
    }
  }
  
  // 关闭下拉菜单
  function closeDropdown() {
    isOpen = false;
  }
  
  // 获取通知列表
  async function fetchNotifications() {
    if (isFetching) return;
    
    isFetching = true;
    try {
      // 获取通知列表
      const response = await http.get(urls.notifications.list);
      notifications = response.slice(0, 5); // 只显示最近5条
      
      // 获取未读数量
      const unreadCountResponse = await http.get(urls.notifications.unreadCount);
      unreadCount = unreadCountResponse.count || 0;
    } catch (err) {
      console.warn('获取通知失败:', err);
    } finally {
      isFetching = false;
    }
  }
  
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
      console.warn('标记已读失败:', err);
    }
  }
  
  // 标记所有通知为已读
  async function markAllAsRead() {
    if (isMarkingAllRead) return;
    
    isMarkingAllRead = true;
    try {
      await http.put(urls.notifications.markAllRead);
      
      // 更新本地状态
      notifications.forEach(notification => {
        notification.is_read = true;
      });
      unreadCount = 0;
    } catch (err) {
      console.warn('标记全部已读失败:', err);
    } finally {
      isMarkingAllRead = false;
    }
  }
  
  // 跳转到相关内容
  function navigateToRelated(notification, event) {
    event.stopPropagation();
    
    if (!notification.is_read) {
      markAsRead(notification.notification_id);
    }
    
    // 关闭下拉菜单
    closeDropdown();
    
    // 跳转
    if (notification.related_type === 'article' || notification.type === 'article_like') {
      goto(`/articles/${notification.related_id || notification.article_id}`);
    } else if (notification.related_type === 'comment') {
      goto(`/articles/${notification.article_id}#comment-${notification.related_id}`);
    }
  }
  
  // 跳转到通知页面
  function goToNotificationsPage(event) {
    event.stopPropagation();
    closeDropdown();
    goto('/notifications');
  }
  
  // 格式化时间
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
  
  // 点击外部关闭下拉菜单
  function handleClickOutside(event) {
    // 使用更直接的方式检查
    const button = event.target.closest('.notification-button');
    const dropdown = event.target.closest('.notification-dropdown');
    
    // 如果点击的不是按钮或下拉菜单内部，则关闭
    if (isOpen && !button && !dropdown) {
      closeDropdown();
    }
  }
  
  // 键盘事件处理
  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      closeDropdown();
    }
  }
  
  onMount(() => {
    // 获取未读数量
    fetchNotifications();
    
    // 添加事件监听器
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
  });
  
  onDestroy(() => {
    // 清理事件监听器
    document.removeEventListener('click', handleClickOutside);
    document.removeEventListener('keydown', handleKeyDown);
  });
</script>

<button 
  class="notification-button"
  on:click={toggleDropdown}
  aria-expanded={isOpen}
  aria-label="通知菜单"
> 
  <span class="notification-icon">🔔</span>
  {#if unreadCount > 0}
    <span class="unread-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
  {/if}
</button>

{#if isOpen}
  <div class="notification-dropdown" role="menu">
    <div class="dropdown-header" role="heading" aria-level="3">
      <h3>通知</h3>
      <button 
        class="mark-all-read-button"
        on:click={markAllAsRead}
        disabled={unreadCount === 0 || isMarkingAllRead}
        aria-label="标记所有为已读"
      >
        {isMarkingAllRead ? '处理中...' : '全部已读'}
      </button>
    </div>
    
    <div class="notification-list">
      {#if isFetching}
        <div class="loading-item">加载中...</div>
      {:else if notifications.length === 0}
        <div class="empty-item">暂无通知</div>
      {:else}
        {#each notifications as notification}
          <div 
            class={`notification-item ${notification.is_read ? 'read' : 'unread'}`}
            role="menuitem"
            on:click={(e) => navigateToRelated(notification, e)}
            tabindex="0"
            on:keydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                navigateToRelated(notification, e);
              }
            }}
          >
            <div class="notification-content">
              <div class="notification-text">
                <span class="user-name">{notification.username || '未知用户'}</span>
                <span class="notification-type">{getNotificationTypeText(notification.type)}</span>
                {#if notification.article_title}
                  <span class="article-title">{notification.article_title}</span>
                {/if}
              </div>
              {#if (notification.type === 'comment' || notification.type === 'reply') && notification.content}
                <span class="notification-preview">{notification.content.substring(0, 50)}{notification.content.length > 50 ? '...' : ''}</span>
              {/if}
              <div class="notification-time">{formatTime(notification.created_at)}</div>
            </div>
          </div>
        {/each}
      {/if}
    </div>
    
    <div class="dropdown-footer">
      <button 
        class="view-all-button"
        on:click={goToNotificationsPage}
        aria-label="查看所有通知"
      >
        查看所有通知
      </button>
    </div>
  </div>
{/if}

<style>
  .notification-button {
    position: relative;
    background: none;
    border: none;
    cursor: pointer;
    padding: 5px 10px;
    font-size: 18px;
    display: flex;
    align-items: center;
  }
  
  .notification-icon {
    font-size: 20px;
  }
  
  .unread-badge {
    position: absolute;
    top: 0;
    right: 0;
    background-color: #ff4757;
    color: white;
    font-size: 12px;
    font-weight: bold;
    padding: 2px 6px;
    border-radius: 50%;
    min-width: 16px;
    text-align: center;
    line-height: 16px;
  }
  
  .notification-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    left: auto;
    margin-top: 5px;
    width: 350px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 1000;
    /* 使用CSS变量在JavaScript中动态设置安全位置 */
    transform: translateX(var(--dropdown-adjust, 0));
  }
  
  .dropdown-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 15px;
    border-bottom: 1px solid #eee;
  }
  
  .dropdown-header h3 {
    margin: 0;
    font-size: 16px;
    color: #333;
  }
  
  .mark-all-read-button {
    background: none;
    border: 1px solid #ddd;
    border-radius: 4px;
    padding: 4px 8px;
    font-size: 12px;
    cursor: pointer;
    color: #666;
  }
  
  .mark-all-read-button:hover:not(:disabled) {
    background-color: #f5f5f5;
  }
  
  .mark-all-read-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  .notification-list {
    max-height: 400px;
    overflow-y: auto;
  }
  
  .notification-item {
    padding: 12px 15px;
    border-bottom: 1px solid #f5f5f5;
    cursor: pointer;
  }
  
  .notification-item:hover {
    background-color: #f9f9f9;
  }
  
  .notification-item.unread {
    background-color: #e3f2fd;
  }
  
  .notification-item:last-child {
    border-bottom: none;
  }
  
  .notification-content {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .notification-text {
    font-size: 14px;
    line-height: 1.4;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
  }
  
  .user-name, .article-title {
    font-weight: bold;
    color: #333;
    margin-right: 5px;
  }
  
  .notification-type {
    color: #666;
    margin-right: 5px;
  }
  
  .notification-preview {
    font-size: 12px;
    color: #666;
    white-space: normal;
    word-wrap: break-word;
    line-height: 1.3;
    max-width: 100%;
    padding: 4px 0;
  }
  
  .notification-time {
    font-size: 11px;
    color: #aaa;
  }
  
  .loading-item, .empty-item {
    padding: 20px 15px;
    text-align: center;
    color: #999;
    font-size: 14px;
  }
  
  .dropdown-footer {
    padding: 10px 15px;
    border-top: 1px solid #eee;
    text-align: center;
  }
  
  .view-all-button {
    background: none;
    border: none;
    color: #2196F3;
    cursor: pointer;
    font-size: 14px;
    padding: 5px;
  }
  
  .view-all-button:hover {
    text-decoration: underline;
  }
  
  /* 确保菜单在小屏幕上也能正常显示 */
  @media (max-width: 480px) {
    .notification-dropdown {
      width: 280px;
      right: auto;
      left: 50%;
      transform: translateX(-50%);
    }
  }
</style>
<!-- 
  组件名称：通知下拉组件
  功能说明：在导航栏中显示通知图标和未读数量，点击展开通知列表
  作者：开发者名字
  协作说明：UI开发人员请只修改HTML结构和CSS样式部分，保留script中的交互逻辑
  重要提示：修改时请保留所有class名称，仅调整样式属性
-->

<script>
  import { onMount, onDestroy } from 'svelte';
  import { goto } from '$app/navigation';
  // 导入共享的通知类型定义
  import { getNotificationTypeText, getNotificationIcon } from '$lib/utils/notificationTypes.js';
  // 导入共享的通知store
  import { notificationStore } from '$lib/stores/notificationStore.js';

  // 控制是否显示未读数量（navbar只显示红点，profile显示数量）
  export let showCount = true;

  let isOpen = false;
  let isMarkingAllRead = false;

  // 使用store中的状态
  $: notifications = $notificationStore.notifications;
  $: unreadCount = $notificationStore.unreadCount;
  $: isFetching = $notificationStore.isFetching;
  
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
    try {
      await notificationStore.fetchNotifications(5); // 只显示最近5条
    } catch (err) {
      console.warn('Failed to fetch notifications:', err);
    }
  }
  
  // 标记通知为已读
  async function markAsRead(notificationId) {
    try {
      await notificationStore.markAsRead(notificationId);
    } catch (err) {
      console.warn('Failed to mark as read:', err);
    }
  }

  // 标记所有通知为已读
  async function markAllAsRead() {
    if (isMarkingAllRead) return;

    isMarkingAllRead = true;
    try {
      await notificationStore.markAllAsRead();
      // 刷新通知列表以显示更新后的状态
      await fetchNotifications();
    } catch (err) {
      console.warn('Failed to mark all as read:', err);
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

    // 跳转到ArticleDetailPage
    if (notification.article_id) {
      goto(`/ArticleDetails?id=${notification.article_id}`);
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

    if (diffInMins < 1) return 'Just now';
    if (diffInMins < 60) return `${diffInMins} min ago`;
    if (diffInHours < 24) return `${diffInHours} hr ago`;
    if (diffInDays < 30) return `${diffInDays} d ago`;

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
  
  // Auto-refresh interval
  let refreshInterval;

  onMount(() => {
    // 获取未读数量
    fetchNotifications();

    // 添加事件监听器
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    // Auto-refresh notifications every 30 seconds
    refreshInterval = setInterval(() => {
      fetchNotifications();
    }, 30000);
  });

  onDestroy(() => {
    // 清理事件监听器
    document.removeEventListener('click', handleClickOutside);
    document.removeEventListener('keydown', handleKeyDown);

    // 清理定时器
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }
  });
</script>

<button
  class="notification-button"
  on:click={toggleDropdown}
  aria-expanded={isOpen}
  aria-label="Notification menu"
>
  <svg class="notification-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
  </svg>
  {#if unreadCount > 0}
    {#if showCount}
      <span class="unread-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
    {:else}
      <span class="unread-dot"></span>
    {/if}
  {/if}
</button>

{#if isOpen}
  <div class="notification-dropdown" role="menu">
    <div class="dropdown-header" role="heading" aria-level="3">
      <h3>Notifications</h3>
      <button
        class="mark-all-read-button"
        on:click={markAllAsRead}
        disabled={unreadCount === 0 || isMarkingAllRead}
        aria-label="Mark all as read"
      >
        {isMarkingAllRead ? 'Processing...' : 'Mark All Read'}
      </button>
    </div>

    <div class="notification-list">
      {#if isFetching}
        <div class="loading-item">Loading...</div>
      {:else if notifications.length === 0}
        <div class="empty-item">No notifications</div>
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
                <span class="user-name">{notification.username || 'Unknown user'}</span>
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
        aria-label="View all notifications"
      >
        View All Notifications
      </button>
    </div>
  </div>
{/if}

<style>
  /* Neobrutalism Style - Match Logout Button */
  .notification-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.75em 1em;
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    background-color: var(--paper-white, #fff);
    color: var(--ink-black, #212121);
    cursor: pointer;
    transition: all 0.1s ease;
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .notification-button:hover {
    background-color: var(--primary-yellow, #ffd93d);
    transform: translateY(-2px);
    box-shadow: 0.2em 0.2em 0 var(--ink-black, #212121);
  }

  .notification-button:active {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  .notification-icon {
    width: 1.2em;
    height: 1.2em;
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* Red Badge for Unread Count - Keep Red Alert Function */
  .unread-badge {
    position: absolute;
    top: -0.3em;
    right: -0.3em;
    background-color: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
    font-size: 0.7em;
    font-weight: 700;
    padding: 0.2em 0.5em;
    border-radius: 999px;
    min-width: 1.5em;
    text-align: center;
    line-height: 1.2;
    border: 2px solid var(--ink-black, #212121);
    box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  /* Red Dot for Unread Indicator (no count) */
  .unread-dot {
    position: absolute;
    top: -0.2em;
    right: -0.2em;
    width: 0.8em;
    height: 0.8em;
    background-color: var(--accent-red, #ef4444);
    border-radius: 50%;
    border: 2px solid var(--ink-black, #212121);
    box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
    animation: pulse-dot 2s ease-in-out infinite;
  }

  @keyframes pulse-dot {
    0%, 100% {
      transform: scale(1);
      opacity: 1;
    }
    50% {
      transform: scale(1.1);
      opacity: 0.9;
    }
  }

  /* Dropdown - Neobrutalism Style */
  .notification-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    left: auto;
    margin-top: 0.5em;
    width: 350px;
    background: var(--paper-white, #fff);
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black, #212121);
    z-index: 10000;
    transform: translateX(var(--dropdown-adjust, 0));
    animation: dropdownSlideIn 0.2s ease-out;
  }

  @keyframes dropdownSlideIn {
    from {
      opacity: 0;
      transform: translateX(var(--dropdown-adjust, 0)) translateY(-0.5em);
    }
    to {
      opacity: 1;
      transform: translateX(var(--dropdown-adjust, 0)) translateY(0);
    }
  }

  .dropdown-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1em 1.2em;
    border-bottom: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    background-color: var(--primary-yellow, #ffd93d);
  }

  .dropdown-header h3 {
    margin: 0;
    font-size: 1.1em;
    font-weight: 700;
    color: var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .mark-all-read-button {
    background: var(--paper-white, #fff);
    border: var(--border-stroke, 0.1em) solid var(--ink-black, #212121);
    border-radius: 0.3em;
    padding: 0.4em 0.8em;
    font-size: 0.75em;
    font-weight: 700;
    cursor: pointer;
    color: var(--ink-black, #212121);
    transition: all 0.1s ease;
    box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
  }

  .mark-all-read-button:hover:not(:disabled) {
    background-color: var(--accent-blue, #3498db);
    color: var(--paper-white, #fff);
    transform: translateY(-1px);
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
  }

  .mark-all-read-button:active:not(:disabled) {
    transform: translate(0.1em, 0.1em);
    box-shadow: none;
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
    padding: 1em 1.2em;
    border-bottom: var(--border-stroke, 0.1em) solid #e5e7eb;
    cursor: pointer;
    transition: all 0.1s ease;
  }

  .notification-item:hover {
    background-color: #f9fafb;
    transform: translateX(0.2em);
  }

  /* Red Background for Unread Items */
  .notification-item.unread {
    background-color: #ffebee;
    border-left: 0.3em solid var(--accent-red, #ef4444);
  }

  .notification-item:last-child {
    border-bottom: none;
  }

  .notification-content {
    display: flex;
    flex-direction: column;
    gap: 0.4em;
  }

  .notification-text {
    font-size: 0.9em;
    line-height: 1.4;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.3em;
  }

  .user-name, .article-title {
    font-weight: 700;
    color: var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .notification-type {
    color: #6b7280;
    font-weight: 600;
  }

  .notification-preview {
    font-size: 0.85em;
    color: #6b7280;
    white-space: normal;
    word-wrap: break-word;
    line-height: 1.4;
    max-width: 100%;
    padding: 0.3em 0;
  }

  .notification-time {
    font-size: 0.75em;
    color: #9ca3af;
    font-weight: 600;
  }

  .loading-item, .empty-item {
    padding: 2em 1.2em;
    text-align: center;
    color: #9ca3af;
    font-size: 0.9em;
    font-weight: 600;
  }

  .dropdown-footer {
    padding: 0.8em 1.2em;
    border-top: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    text-align: center;
    background-color: #f9fafb;
  }

  .view-all-button {
    background: var(--accent-blue, #3498db);
    border: var(--border-stroke, 0.1em) solid var(--ink-black, #212121);
    border-radius: 0.3em;
    color: var(--paper-white, #fff);
    cursor: pointer;
    font-size: 0.85em;
    font-weight: 700;
    padding: 0.6em 1.2em;
    transition: all 0.1s ease;
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .view-all-button:hover {
    background-color: var(--accent-red, #ef4444);
    transform: translateY(-2px);
    box-shadow: 0.2em 0.2em 0 var(--ink-black, #212121);
  }

  .view-all-button:active {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  /* Responsive Design */
  @media (max-width: 1024px) {
    .notification-dropdown {
      width: 320px;
    }

    .dropdown-header {
      padding: 0.9em 1em;
    }

    .dropdown-header h3 {
      font-size: 1em;
    }

    .mark-all-read-button {
      font-size: 0.7em;
      padding: 0.35em 0.7em;
    }

    .notification-icon {
      width: 1.1em;
      height: 1.1em;
    }

    .notification-list {
      max-height: 350px;
    }

    .notification-item {
      padding: 0.9em 1em;
    }

    .notification-text {
      font-size: 0.85em;
    }

    .notification-preview {
      font-size: 0.8em;
    }
  }

  @media (max-width: 768px) {
    .notification-button {
      padding: 0.65em 0.85em;
    }

    .notification-icon {
      width: 1em;
      height: 1em;
    }

    .unread-badge {
      font-size: 0.65em;
      padding: 0.15em 0.4em;
    }

    .unread-dot {
      width: 0.7em;
      height: 0.7em;
    }

    .notification-dropdown {
      width: 280px;
      box-shadow: 0.4em 0.4em 0 var(--ink-black, #212121);
    }

    .dropdown-header {
      padding: 0.8em 0.9em;
    }

    .dropdown-header h3 {
      font-size: 0.95em;
    }

    .mark-all-read-button {
      font-size: 0.65em;
      padding: 0.3em 0.6em;
    }

    .notification-list {
      max-height: 300px;
    }

    .notification-item {
      padding: 0.8em 0.9em;
    }

    .notification-text {
      font-size: 0.8em;
    }

    .notification-preview {
      font-size: 0.75em;
    }

    .notification-time {
      font-size: 0.7em;
    }

    .dropdown-footer {
      padding: 0.7em 0.9em;
    }

    .view-all-button {
      font-size: 0.8em;
      padding: 0.5em 1em;
    }
  }

  @media (max-width: 480px) {
    .notification-button {
      padding: 0.5em 0.7em;
    }

    .notification-icon {
      width: 0.9em;
      height: 0.9em;
    }

    .unread-badge {
      font-size: 0.6em;
      padding: 0.1em 0.35em;
      top: -0.25em;
      right: -0.25em;
    }

    .unread-dot {
      width: 0.65em;
      height: 0.65em;
      top: -0.15em;
      right: -0.15em;
    }

    .notification-dropdown {
      width: 95vw;
      max-width: 320px;
      right: 50%;
      left: auto;
      transform: translateX(50%);
      box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
    }

    .dropdown-header {
      padding: 0.7em 0.8em;
      flex-wrap: wrap;
      gap: 0.5em;
    }

    .dropdown-header h3 {
      font-size: 0.85em;
    }

    .mark-all-read-button {
      font-size: 0.6em;
      padding: 0.3em 0.5em;
    }

    .notification-list {
      max-height: 250px;
    }

    .notification-item {
      padding: 0.7em 0.8em;
    }

    .notification-text {
      font-size: 0.75em;
      gap: 0.2em;
    }

    .notification-preview {
      font-size: 0.7em;
      padding: 0.2em 0;
    }

    .notification-time {
      font-size: 0.65em;
    }

    .loading-item, .empty-item {
      padding: 1.5em 0.8em;
      font-size: 0.85em;
    }

    .dropdown-footer {
      padding: 0.6em 0.8em;
    }

    .view-all-button {
      font-size: 0.75em;
      padding: 0.5em 0.9em;
      box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
    }

    .view-all-button:hover {
      box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
    }

    .view-all-button:active {
      transform: translate(0.1em, 0.1em);
    }
  }
</style>
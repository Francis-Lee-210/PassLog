<!-- 
  页面名称：个人资料页面
  功能说明：展示当前登录用户的个人信息，支持编辑个人资料和上传头像
  作者：开发者名字
  协作说明：UI开发人员请只修改HTML结构和CSS样式部分，保留script中的交互逻辑
  重要提示：修改时请保留所有class名称，仅调整样式属性
-->

<script>
  import { onMount } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import AvatarUpload from '$lib/components/AvatarUpload.svelte';
  import Navigation from '$lib/components/Navigation.svelte';
  import NotificationDropdown from '$lib/components/NotificationDropdown.svelte';
  import { goto } from '$app/navigation';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';
  import LoginPrompt from '$lib/components/LoginPrompt.svelte';
  
  const http = makeClient();
  
  let user = null;
  let isLoading = true;
  let error = '';
  let isEditing = false;
  let editForm = {};
  let saveError = '';
  let saveSuccess = false;
  let activeTab = 'articles';
  // My Articles state
  let myArticles = [];
  let myLoading = false;
  let myError = '';
  
  // 新增：用于引用AvatarUpload组件的实例
  let avatarUploadComponent = null;
  // 新增：标记是否有新的头像需要上传
  let hasNewAvatar = false;
  
  // 与 Navigation.svelte 保持一致的登录判断与登出逻辑
  function isLoggedIn() {
    try {
      return !!localStorage.getItem('token');
    } catch {
      return false;
    }
  }
  
  async function handleLogout() {
    http.clearToken();
    try {
      await http.post('/api/logout');
    } catch (err) {
      console.warn('Logout API call failed, but local token cleared successfully:', err);
    }
    window.location.href = '/';
  }
  
  function switchTab(tab) {
    activeTab = tab;
    if (activeTab === 'articles') {
      // 切换到“我的文章”时加载数据
      loadMyArticles();
    }
  }

  function plainExcerpt(html = '', max = 200) {
    try {
      const text = String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      return text.length > max ? text.slice(0, max) + '...' : text;
    } catch {
      return '';
    }
  }

  async function loadMyArticles() {
    myLoading = true;
    myError = '';
    try {
      // 需要当前用户信息以确保过滤
      if (!user) {
        await fetchUserProfile();
      }
      const listUrl = urls.articles.list({ my: true, sortBy: 'date' });
      const data = await http.get(listUrl);
      let items = Array.isArray(data) ? data : [];
      const uid = user?.id || user?.user_id;
      const uname = user?.username;
      if (uid || uname) {
        items = items.filter((a) => (uid ? a.user_id === uid : (uname ? a.username === uname : false)));
      }
      myArticles = items;
    } catch (err) {
      console.error('Failed to load my articles:', err);
      myError = 'Failed to load my articles, please try again later';
      myArticles = [];
    } finally {
      myLoading = false;
    }
  }

  onMount(async () => {
    try {
      await fetchUserProfile();
    } finally {
      if (activeTab === 'articles') {
        loadMyArticles();
      }
    }
  });
  
  async function fetchUserProfile() {
    try {
      isLoading = true;
      error = '';
      
      const response = await http.get(urls.users.currentUser);
      
      if (response.profile_pic_url) {
        if (response.profile_pic_url.startsWith('http://') || response.profile_pic_url.startsWith('https://')) {
          response.profile_pic_url = response.profile_pic_url;
        } else if (response.profile_pic_url.startsWith('/')) {
          const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
          response.profile_pic_url = baseUrl + response.profile_pic_url;
        } else {
          const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
          response.profile_pic_url = baseUrl + '/' + response.profile_pic_url;
        }
      }
      
      user = response;
      
      editForm = {
        real_name: user.real_name || '',
        birthday: user.birthday || '',
        bio: user.bio || ''
      };
      
      console.log('User information retrieved successfully:', user);
    } catch (err) {
      console.error('Failed to retrieve user information:', err);
      
      if (err.status === 401) {
        error = 'Please login first';
        setTimeout(() => {
          goto('/');
        }, 1500);
      } else {
        error = err.message || 'Failed to retrieve user information';
      }
    } finally {
      isLoading = false;
    }
  }
  
  function handleAvatarUploadSuccess(response) {
    // 适应新的回调参数格式
    if (response.hasNewAvatar) {
      hasNewAvatar = true;
      // 不需要立即更新头像URL，等待保存时一起处理
    } else if (response.profilePicUrl || response.avatarUrl) {
      // 兼容保存时上传的情况
      const newAvatarUrl = response.profilePicUrl || response.avatarUrl;
      
      if (newAvatarUrl.startsWith('http://') || newAvatarUrl.startsWith('https://')) {
        user.profile_pic_url = newAvatarUrl;
      } else if (newAvatarUrl.startsWith('/')) {
        const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
        user.profile_pic_url = baseUrl + newAvatarUrl;
      } else {
        const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
        user.profile_pic_url = baseUrl + '/' + newAvatarUrl;
      }
    }
  }
  
  function startEditing() {
    saveError = '';
    saveSuccess = false;
    hasNewAvatar = false;
    
    editForm = {
      real_name: user.real_name || '',
      birthday: user.birthday || '',
      bio: user.bio || ''
    };
    
    isEditing = true;
  }
  
  function cancelEditing() {
    isEditing = false;
    saveError = '';
    saveSuccess = false;
    hasNewAvatar = false;
    // 重置头像上传组件状态
    if (avatarUploadComponent && avatarUploadComponent.selectedFile) {
      avatarUploadComponent.selectedFile = null;
      // 触发组件内部的取消逻辑
      const cancelUploadMethod = avatarUploadComponent.cancelUpload;
      if (typeof cancelUploadMethod === 'function') {
        cancelUploadMethod();
      }
    }
  }
  
  async function saveProfile() {
    try {
      saveError = '';
      saveSuccess = false;
      
      // 步骤1：如果有新头像，先上传头像
      let avatarResponse = null;
      if (hasNewAvatar && avatarUploadComponent && avatarUploadComponent.uploadAvatar) {
        avatarResponse = await avatarUploadComponent.uploadAvatar();
      }
      
      // 步骤2：保存用户资料
      // 创建安全的更新数据对象，确保没有undefined值
      const updateData = {
        real_name: editForm.real_name || '',
        birthday: editForm.birthday || '',
        bio: editForm.bio || ''
      };
      
      const response = await http.put(urls.users.updateProfile, updateData);
      
      // 步骤3：安全地更新用户数据
      if (response) {
        user.real_name = response.real_name || '';
        user.birthday = response.birthday || '';
        user.bio = response.bio || '';
      }
      
      // 步骤4：处理头像上传响应
      if (avatarResponse) {
        handleAvatarUploadSuccess(avatarResponse);
      }
      
      // 重置状态
      hasNewAvatar = false;
      saveSuccess = true;
      isEditing = false;
      
      setTimeout(() => {
        saveSuccess = false;
      }, 3000);
    } catch (err) {
      console.error('Failed to save profile:', err);
      // 安全地获取错误信息
      saveError = (err && err.message) ? String(err.message) : 'Failed to save profile, please try again';
      
      setTimeout(() => {
        saveError = '';
      }, 3000);
    }
  }
  
  onMount(() => {
    fetchUserProfile();
  });
</script>

<svelte:head>
  <title>Profile</title>
</svelte:head>

<!-- Loading state - can modify styles -->
{#if isLoading}
  <div class="loading-container">
    <p>Loading...</p>
  </div>
{:else if error}
  <!-- 错误提示 - 可修改样式 -->
  <div class="error-container" data-error={error}>
    <p>{error}</p>
    {#if error !== 'Please login first'}
      <p class="login-prompt">Please <a href="/">login first</a></p>
    {/if}
  </div>
{:else if user}
  <!-- 统一为 Profile.svelte 风格：wrapper + card + tabs，保留功能与card宽度 -->
  <div class="wrapper">
    <div class="profile_container">
      <div class="profile_header">
        <div class="profile_header_content">
          <div class="profile_main_info">
            <!-- 头像区域（保留原结构） -->
            <div class="avatar-section">
              {#if user.profile_pic_url}
                <img 
                  class="user-avatar" 
                  src={user.profile_pic_url} 
                  alt="{user.username}'s avatar" 
                  on:error={() => {
                    // 保持此前修复：图片加载失败时清空URL以触发占位头像展示
                    user.profile_pic_url = '';
                  }}
                />
              {:else}
                <div class="avatar-placeholder">
                  <span class="avatar-initial">{user.username.charAt(0).toUpperCase()}</span>
                </div>
              {/if}
            </div>
            
            <!-- 用户信息与编辑区域（保留原逻辑） -->
            <div class="user-info-section">
              <h1 class="profile-title">Profile</h1>
              <h2 class="username-display">Username: {user.username}</h2>
              
              {#if isEditing}
                <div class="edit-form">
                  <div class="form-group">
                    <label for="real_name">Real Name:</label>
                    <input type="text" id="real_name" bind:value={editForm.real_name} placeholder="Enter your real name" class="form-input" />
                  </div>
                  <div class="form-group">
                    <label for="birthday">Birthday:</label>
                    <input type="date" id="birthday" bind:value={editForm.birthday} class="form-input" />
                  </div>
                  <div class="form-group">
                    <label for="bio">Bio:</label>
                    <textarea id="bio" bind:value={editForm.bio} placeholder="Enter your bio" rows="4" class="form-textarea"></textarea>
                  </div>
                  <div class="avatar-management-section">
                    <h3 class="section-title">Change Avatar</h3>
                    <AvatarUpload bind:this={avatarUploadComponent} currentAvatar={user.profile_pic_url || ''} userId={user.id || user.user_id} onUploadSuccess={handleAvatarUploadSuccess} />
                  </div>
                  <div class="edit-action-buttons">
                    <button type="button" class="save-button" on:click={saveProfile}>Save Changes</button>
                    <button type="button" class="cancel-button" on:click={cancelEditing}>Cancel</button>
                  </div>
                  {#if saveError}
                    <div class="save-error-message"><p>{saveError}</p></div>
                  {/if}
                  {#if saveSuccess}
                    <div class="save-success-message"><p>Profile saved successfully!</p></div>
                  {/if}
                </div>
              {:else}
                <div class="info-details">
                  <p class="info-item"><strong>Real Name:</strong> {user.real_name || 'Not set'}</p>
                  {#if user.birthday}
                    <p class="info-item"><strong>Birthday:</strong> {new Date(user.birthday).toLocaleDateString('en-US')}</p>
                  {:else}
                    <p class="info-item info-item-empty"><strong>Birthday:</strong> Not set</p>
                  {/if}
                  {#if user.bio}
                    <p class="info-item"><strong>Bio:</strong> {user.bio}</p>
                  {:else}
                    <p class="info-item info-item-empty"><strong>Bio:</strong> Not set</p>
                  {/if}
                </div>
                <div class="action-buttons-section">
                  <button type="button" class="edit-button" on:click={startEditing}>Edit Profile</button>
                  <a href="/" class="back-button">Back to Home</a>
                </div>
              {/if}
            </div>
          </div>
          
          <!-- 通知与登出（引用 Navigation 的功能） -->
          {#if isLoggedIn()}
            <div class="profile_actions">
              <div class="notification-container">
                <NotificationDropdown />
              </div>
              <button class="action_button logout_button" on:click={handleLogout}>Logout</button>
            </div>
          {/if}
        </div>
        
        {#if user.bio}
          <div class="profile_bio">
            <p class="bio_text">{user.bio}</p>
          </div>
        {/if}
      </div>

      <!-- 选项卡导航 -->
      <div class="profile_navigation">
        <button class="nav_tab {activeTab === 'articles' ? 'active' : ''}" on:click={() => switchTab('articles')}>My Articles</button>
        <button class="nav_tab {activeTab === 'liked' ? 'active' : ''}" on:click={() => switchTab('liked')}>Liked Articles</button>
        <button class="nav_tab {activeTab === 'about' ? 'active' : ''}" on:click={() => switchTab('about')}>About Me</button>
      </div>

      <!-- 选项卡内容 -->
      <div class="profile_content">
        {#if activeTab === 'articles'}
          {#if myLoading}
            <div class="empty_state"><p>Loading articles...</p></div>
          {:else if myError}
            <div class="empty_state"><p>{myError}</p></div>
          {:else if myArticles.length === 0}
            <div class="empty_state">
              <h3>No Articles Yet</h3>
              <p>Your published articles will appear here.</p>
            </div>
          {:else}
            <section class="article_list">
              {#each myArticles as art}
                <article class="article_item_card">
                  <h2 class="item_title"><a class="link" href="/articles/{art.article_id}">{art.title}</a></h2>
                  <p class="item_meta"><small>Published on {new Date(art.created_at).toLocaleString()}</small></p>
                  <p class="item_excerpt">{plainExcerpt(art.content, 200)}</p>
                  <p class="item_likes">❤️ {art.likes} likes</p>
                </article>
              {/each}
            </section>
          {/if}
        {:else if activeTab === 'liked'}
          <div class="empty_state">
            <svg class="empty_icon" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
            <h3>No Liked Articles Yet</h3>
            <p>Articles you like will appear here.</p>
          </div>
        {:else if activeTab === 'about'}
          <div class="about_section">
            <div class="about_card">
              <h3>About Me</h3>
              <p>{user.bio || 'No bio set'}</p>
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  /* 【可安全修改】基础布局样式 */
  .loading-container,
  .error-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 50vh;
    padding: 20px;
  }
  
  .error-container {
    color: red;
  }
  
  .login-prompt {
    margin-top: 10px;
    font-size: 14px;
  }
  
  .profile-container {
    max-width: 600px;
    margin: 0 auto;
    padding: 20px;
    background-color: #f9f9f9;
    border-radius: 8px;
  }
  
  /* 【可安全修改】标题样式 */
  .profile-title {
    text-align: center;
    color: #333;
  }
  
  /* 【可安全修改】头像区域样式 */
  .avatar-section {
    display: flex;
    justify-content: center;
    margin-bottom: 20px;
  }
  
  .user-avatar {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #ddd;
  }
  
  .avatar-placeholder {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background-color: #e0e0e0;
    display: flex;
    justify-content: center;
    align-items: center;
    border: 2px solid #ddd;
  }
  
  .avatar-initial {
    font-size: 48px;
    color: #999;
  }
  
  /* 【可安全修改】用户信息区域样式 */
  .user-info-section {
    margin-bottom: 20px;
  }
  
  .username-display {
    color: #444;
  }
  
  .info-details {
    margin-top: 15px;
  }
  
  .info-item {
    margin: 8px 0;
  }
  
  .info-item-empty {
    color: #777;
  }
  
  /* 【可安全修改】头像管理区域样式 */
  .avatar-management-section {
    margin-top: 30px;
  }
  
  .section-title {
    color: #555;
    border-bottom: 1px solid #ddd;
    padding-bottom: 8px;
  }
  
  /* 【可安全修改】操作按钮区域样式 */
  .action-buttons-section {
    margin-top: 30px;
    display: flex;
    gap: 15px;
    justify-content: center;
    align-items: center;
  }
  
  /* 统一按钮基础样式 */
  .back-button,
  .edit-button {
    flex: 1;
    max-width: 150px;
    min-width: 120px;
    height: 44px;
    padding: 12px 16px;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    text-align: center;
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    line-height: 1;
  }
  
  .back-button {
    background-color: #4CAF50;
  }
  
  .back-button:hover {
    background-color: #45a049;
  }
  
  .edit-button {
    background-color: #2196F3;
  }
  
  .edit-button:hover {
    background-color: #1976D2;
  }
  
  /* 新增：编辑表单样式 */
  .edit-form {
    margin-top: 20px;
  }
  
  .form-group {
    margin-bottom: 15px;
  }
  
  .form-group label {
    display: block;
    margin-bottom: 5px;
    font-weight: bold;
    color: #555;
  }
  
  .form-input,
  .form-textarea {
    width: 100%;
    padding: 8px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
  }
  
  .form-input:focus,
  .form-textarea:focus {
    outline: none;
    border-color: #2196F3;
    box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.2);
  }
  
  .form-textarea {
    resize: vertical;
  }
  
  /* 新增：编辑操作按钮样式 */
  .edit-action-buttons {
    margin-top: 20px;
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  
  .save-button {
    padding: 8px 16px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .save-button:hover {
    background-color: #45a049;
  }
  
  .cancel-button {
    padding: 8px 16px;
    background-color: #f44336;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .cancel-button:hover {
    background-color: #d32f2f;
  }
  
  /* 新增：保存状态提示样式 */
  .save-error-message {
    margin-top: 15px;
    padding: 10px;
    background-color: #ffebee;
    border-left: 4px solid #f44336;
    color: #c62828;
    border-radius: 4px;
  }
  
  .save-success-message {
    margin-top: 15px;
    padding: 10px;
    background-color: #e8f5e9;
    border-left: 4px solid #4CAF50;
    color: #2e7d32;
    border-radius: 4px;
  }
  
  /* 确保在编辑模式下头像管理区域有适当的样式 */
  .edit-form .avatar-management-section {
    margin-top: 25px;
    padding-top: 15px;
    border-top: 1px solid #eee;
  }

  /* 追加：与 Profile.svelte 风格一致的布局与按钮样式（保留600px卡片宽度） */
  .wrapper {
    min-height: 100vh;
    background: var(--paper-white, #fafafa);
    padding: 2rem 1rem;
  }
  .profile_container {
    max-width: 600px;
    margin: 0 auto;
  }
  .profile_header {
    background: #fff;
    border-radius: 16px;
    padding: 1.5rem;
    margin-bottom: 1.5rem;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    border: var(--border-stroke, 1.5px) solid var(--ink-black, #111);
  }
  .profile_header_content {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1rem;
    gap: 1rem;
  }
  .profile_main_info {
    display: flex;
    gap: 1rem;
    align-items: flex-start;
    flex: 1;
  }
  .profile_actions {
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
  }
  .notification-container {
    position: relative;
    display: inline-block;
    /* 可选：确保层级在卡片之上 */
    z-index: 1100;
  }
  .profile_bio { margin-bottom: 0.5rem; }
  .bio_text { font-size: 1rem; line-height: 1.6; color: var(--ink-black, #111); margin: 0; }

  /* tabs */
  .profile_navigation {
    display: flex;
    background: #fff;
    border-radius: 12px;
    padding: 0.5rem;
    margin-bottom: 1.5rem;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    border: var(--border-stroke, 1.5px) solid var(--ink-black, #111);
  }
  .nav_tab {
    flex: 1;
    padding: 0.75rem 1rem;
    border: none;
    background: transparent;
    color: #666;
    font-weight: 600;
    cursor: pointer;
    border-radius: 8px;
    transition: all 0.2s ease;
  }
  .nav_tab.active { background: var(--primary-yellow, #ffe26a); color: var(--ink-black, #111); }
  .nav_tab:hover:not(.active) { background: #f5f5f5; color: var(--ink-black, #111); }
  .profile_content { min-height: 300px; }
  .article_list { display: grid; grid-template-columns: 1fr; gap: 1rem; }
  .article_item_card { background: #fff; border-radius: 12px; padding: 1rem; border: var(--border-stroke, 1.5px) solid var(--ink-black, #111); box-shadow: 0 2px 10px rgba(0,0,0,0.08); }
  .item_title { margin: 0 0 0.5rem; font-size: 1.15rem; font-weight: 700; }
  .item_meta { margin: 0 0 0.75rem; color: #666; }
  .item_excerpt { margin: 0 0 0.75rem; color: var(--ink-black, #111); }
  .item_likes { margin: 0; color: #d32f2f; font-weight: 600; }

  /* avatar尺寸贴近Profile.svelte */
  .avatar-section { margin-bottom: 0; }
  .user-avatar { width: 80px; height: 80px; border: var(--border-stroke, 1.5px) solid var(--ink-black, #111); }
  .avatar-placeholder { width: 80px; height: 80px; background-color: var(--primary-yellow, #ffe26a); border: var(--border-stroke, 1.5px) solid var(--ink-black, #111); }
  .avatar-initial { font-size: 1.5rem; color: var(--ink-black, #111); font-weight: bold; }

  /* 空状态与About card */
  .empty_state { text-align: center; padding: 2rem 1rem; color: #666; }
  .empty_icon { width: 40px; height: 40px; stroke: currentColor; fill: none; stroke-width: 1.5; margin-bottom: 0.75rem; opacity: 0.5; }
  .about_section { background: #fff; border-radius: 12px; padding: 1.5rem; border: var(--border-stroke, 1.5px) solid var(--ink-black, #111); }

  /* 统一按钮视觉：覆盖现有按钮类，保持功能不变 */
  .back-button,
  .edit-button,
  .save-button,
  .cancel-button {
    padding: 0.75rem 1.5rem;
    background: #fff;
    color: var(--ink-black, #111);
    border: var(--border-stroke, 1.5px) solid var(--ink-black, #111);
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
  }
  .back-button:hover,
  .edit-button:hover,
  .save-button:hover,
  .cancel-button:hover { background: var(--primary-yellow, #ffe26a); }

  /* 登出按钮样式与Profile一致 */
  .action_button.logout_button {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    border: var(--border-stroke, 1.5px) solid var(--ink-black, #111);
    border-radius: 8px;
    background: #fff;
    color: var(--ink-black, #111);
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    font-size: 0.9rem;
  }
  .action_button.logout_button:hover { background: var(--primary-yellow, #ffe26a); transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); }

  .error-container[data-error="Please login first"] p{
    font-size: 3rem;
    font-weight: 600;
    font-family: 'Rock Salt', cursive;
    color: #e74c3c;
    text-align: center;
    margin: 2rem 0;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.1);
  }

  /* 响应式 */
  @media (max-width: 768px) {
    .wrapper { padding: 1rem 0.5rem; }
    .profile_header { padding: 1rem; }
    .profile_header_content { flex-direction: column; gap: 1rem; }
    .profile_main_info { flex-direction: column; text-align: center; }
    .avatar-section { justify-content: center; }
  }
</style>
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
  import { page } from '$app/stores';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';
  import LoginPrompt from '$lib/components/LoginPrompt.svelte';

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  let user = null; // 页面显示的用户（可能是当前用户或其他用户）
  let currentUser = null; // 当前登录的用户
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

  // Liked Articles state
  let likedArticles = [];
  let likedLoading = false;
  let likedError = '';

  // 收藏数量缓存
  let favoriteCounts = {};

  // 新增：用于引用AvatarUpload组件的实例
  let avatarUploadComponent = null;
  // 新增：标记是否有新的头像需要上传
  let hasNewAvatar = false;

  // 判断是否是查看自己的profile
  $: isOwnProfile = currentUser && user && (currentUser.user_id === user.user_id || currentUser.id === user.user_id);

  // 处理头像URL
  function avatarUrl(url) {
    if (!url) return "/default-avatar.svg";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
  }
  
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
      // 切换到"我的文章"时加载数据
      loadMyArticles();
    } else if (activeTab === 'liked') {
      // 切换到"收藏的文章"时加载数据
      loadLikedArticles();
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

  // 加载单个文章的收藏数量
  async function loadFavoriteCount(articleId) {
    try {
      const res = await http.get(urls.favorites.count(articleId));
      return res.count || 0;
    } catch {
      return 0;
    }
  }

  // 批量加载文章的收藏数量
  async function loadAllFavoriteCounts(articles) {
    const counts = {};
    for (const art of articles) {
      const count = await loadFavoriteCount(art.article_id);
      counts[art.article_id] = count;
    }
    favoriteCounts = { ...favoriteCounts, ...counts };
  }

  async function loadLikedArticles() {
    likedLoading = true;
    likedError = '';
    try {
      // 获取收藏的文章列表
      const data = await http.get(urls.favorites.my({ sortBy: 'date' }));
      likedArticles = Array.isArray(data) ? data : [];
      // 加载收藏数量
      if (likedArticles.length > 0) {
        await loadAllFavoriteCounts(likedArticles);
      }
    } catch (err) {
      console.error('Failed to load liked articles:', err);
      likedError = err.message || 'Failed to load liked articles';
      likedArticles = [];
    } finally {
      likedLoading = false;
    }
  }

  async function loadMyArticles() {
    myLoading = true;
    myError = '';
    try {
      // 需要用户信息以确保过滤
      if (!user) {
        await fetchUserProfile();
      }

      // 如果是查看自己的profile，使用my=true；否则获取所有文章并过滤
      const listUrl = isOwnProfile
        ? urls.articles.list({ my: true, sortBy: 'date' })
        : urls.articles.list({ sortBy: 'date' });

      const data = await http.get(listUrl);
      let items = Array.isArray(data) ? data : [];

      // 过滤出该用户的文章
      const uid = user?.id || user?.user_id;
      const uname = user?.username;
      if (uid || uname) {
        items = items.filter((a) => (uid ? a.user_id === uid : (uname ? a.username === uname : false)));
      }
      myArticles = items;
      // 加载收藏数量
      if (myArticles.length > 0) {
        await loadAllFavoriteCounts(myArticles);
      }
    } catch (err) {
      console.error('Failed to load articles:', err);
      myError = 'Failed to load articles, please try again later';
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

      // 获取URL参数中的userId
      const userId = $page.url.searchParams.get('userId');

      // 先获取当前登录用户信息
      try {
        currentUser = await http.get(urls.users.currentUser);
      } catch (err) {
        console.log('No logged in user or failed to get current user:', err);
        currentUser = null;
      }

      // 根据userId决定获取哪个用户的信息
      if (userId) {
        // 查看其他用户的profile
        const response = await http.get(urls.users.getUserById(userId));
        user = response;
      } else {
        // 查看自己的profile，如果没有登录则显示错误
        if (!currentUser) {
          error = 'Please login first';
          setTimeout(() => {
            goto('/');
          }, 1500);
          return;
        }
        user = currentUser;
      }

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
      // 兼容保存时上传的情况，直接设置新的头像URL（不要在这里调用avatarUrl）
      const newAvatarUrl = response.profilePicUrl || response.avatarUrl;
      user.profile_pic_url = newAvatarUrl;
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
              <img
                class="user-avatar"
                src={avatarUrl(user.profile_pic_url)}
                alt="{user.username}'s avatar"
              />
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
                  {#if isOwnProfile}
                    <button type="button" class="edit-button" on:click={startEditing}>Edit Profile</button>
                  {/if}
                  <a href="/" class="back-button">Back to Home</a>
                </div>
              {/if}
            </div>
          </div>
          
          <!-- 通知与登出（引用 Navigation 的功能） -->
          {#if isOwnProfile && isLoggedIn()}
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
        <button class="nav_tab {activeTab === 'articles' ? 'active' : ''}" on:click={() => switchTab('articles')}>
          My Articles
        </button>
        {#if isOwnProfile}
          <button class="nav_tab {activeTab === 'liked' ? 'active' : ''}" on:click={() => switchTab('liked')}>
            Liked Articles
          </button>
        {/if}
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
              <p>{isOwnProfile ? 'Your published articles will appear here.' : 'This user has not published any articles yet.'}</p>
            </div>
          {:else}
            <section class="article_list">
              {#each myArticles as art}
                <article class="article_item_card">
                  <h2 class="item_title"><a class="link" href="/ArticleDetails?id={art.article_id}">{art.title}</a></h2>
                  <p class="item_meta"><small>Published on {new Date(art.created_at).toLocaleString()}</small></p>
                  <p class="item_excerpt">{plainExcerpt(art.content, 200)}</p>

                  <!-- Stats Row: Like, Comment and Favorite -->
                  <div class="stats_row">
                    <div class="stat_item like_stat">
                      <div class="stat_icon_wrapper">
                        <svg class="stat_icon" viewBox="0 0 24 24">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                      </div>
                      <span class="stat_count">{art.likes || 0}</span>
                    </div>

                    <div class="stat_item comment_stat">
                      <div class="stat_icon_wrapper">
                        <svg class="stat_icon" viewBox="0 0 24 24">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                      </div>
                      <span class="stat_count">{art.comments_count || 0}</span>
                    </div>

                    <div class="stat_item favorite_stat">
                      <div class="stat_icon_wrapper">
                        <svg class="stat_icon" viewBox="0 0 24 24">
                          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                        </svg>
                      </div>
                      <span class="stat_count">{favoriteCounts[art.article_id] || 0}</span>
                    </div>
                  </div>
                </article>
              {/each}
            </section>
          {/if}
        {:else if activeTab === 'liked'}
          {#if likedLoading}
            <div class="empty_state"><p>Loading liked articles...</p></div>
          {:else if likedError}
            <div class="empty_state">
              <p style="color: var(--accent-red);">{likedError}</p>
            </div>
          {:else if likedArticles.length === 0}
            <div class="empty_state">
              <svg class="empty_icon" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
              <h3>No Liked Articles Yet</h3>
              <p>Articles you like will appear here.</p>
            </div>
          {:else}
            <section class="article_list">
              {#each likedArticles as art}
                <article class="article_item_card">
                  <h2 class="item_title"><a class="link" href="/ArticleDetails?id={art.article_id}">{art.title}</a></h2>
                  <p class="item_meta"><small>Favorited on {new Date(art.favorited_at).toLocaleString()}</small></p>
                  <p class="item_excerpt">{plainExcerpt(art.content, 200)}</p>

                  <!-- Stats Row: Like, Comment and Favorite -->
                  <div class="stats_row">
                    <div class="stat_item like_stat">
                      <div class="stat_icon_wrapper">
                        <svg class="stat_icon" viewBox="0 0 24 24">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                      </div>
                      <span class="stat_count">{art.likes || 0}</span>
                    </div>

                    <div class="stat_item comment_stat">
                      <div class="stat_icon_wrapper">
                        <svg class="stat_icon" viewBox="0 0 24 24">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                      </div>
                      <span class="stat_count">{art.comments_count || 0}</span>
                    </div>

                    <div class="stat_item favorite_stat">
                      <div class="stat_icon_wrapper">
                        <svg class="stat_icon" viewBox="0 0 24 24">
                          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                        </svg>
                      </div>
                      <span class="stat_count">{favoriteCounts[art.article_id] || 0}</span>
                    </div>
                  </div>
                </article>
              {/each}
            </section>
          {/if}
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  /* Loading & Error States */
  .loading-container,
  .error-container {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
    padding: 3rem;
    gap: 2rem;
    z-index: 9999;
  }

  .loading-container {
    font-size: 3em;
    font-weight: 700;
    color: var(--paper-white);
    font-family: 'Rock Salt', cursive;
    text-shadow: 0.1em 0.1em 0 var(--ink-black);
    animation: pulse 2s ease-in-out infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.8; transform: scale(1.05); }
  }

  .error-container {
    font-size: 2.5em;
    font-weight: 700;
    color: var(--paper-white);
    font-family: 'Rock Salt', cursive;
    animation: shake 0.5s ease;
  }

  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
    20%, 40%, 60%, 80% { transform: translateX(10px); }
  }

  .error-container p {
    font-size: 1em;
    text-align: center;
    margin: 0;
    padding: 0.5em 1em;
    background-color: var(--paper-white);
    color: var(--accent-red);
    border: var(--border-stroke, 0.2em) solid var(--ink-black);
    border-radius: 0.5em;
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
  }

  .login-prompt {
    margin-top: 1.5rem;
    font-size: 0.6em;
    color: var(--paper-white);
    background-color: rgba(0, 0, 0, 0.3);
    padding: 1em 2em;
    border-radius: 0.5em;
    border: var(--border-stroke, 0.15em) solid var(--paper-white);
  }

  .login-prompt a {
    color: var(--primary-yellow);
    text-decoration: none;
    font-weight: 700;
    border-bottom: 3px solid var(--primary-yellow);
    transition: all 0.2s ease;
    padding: 0.2em 0.5em;
  }

  .login-prompt a:hover {
    color: var(--accent-blue);
    border-bottom-color: var(--accent-blue);
    background-color: var(--paper-white);
    border-radius: 0.3em;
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
    flex: 0 0 auto;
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

  /* Main Wrapper - Gradient Background like ArticleDetailPage */
  .wrapper {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    min-height: 100vh;
    background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
    overflow-y: auto;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: calc(80px + 2em) 1em 2em 1em;
    box-sizing: border-box;
  }

  .profile_container {
    max-width: 800px;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2em;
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

  /* Profile Header Card */
  .profile_header {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 2em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .profile_header:hover {
    transform: translateY(-0.2em);
    box-shadow: 0.6em 0.6em 0 var(--ink-black);
  }

  .profile_header_content {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1.5rem;
    margin-bottom: 1rem;
  }

  .profile_main_info {
    display: flex;
    gap: 1.5rem;
    align-items: flex-start;
    flex: 1;
  }

  .profile_actions {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    flex-shrink: 0;
  }

  .notification-container {
    position: relative;
    display: inline-block;
    z-index: 1100;
  }

  .profile_bio {
    margin-top: 1em;
    padding: 1em;
    background-color: #f8f9fa;
    border: 2px solid var(--ink-black);
    border-radius: 0.5em;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
  }

  .bio_text {
    font-size: 1rem;
    line-height: 1.6;
    color: var(--ink-black);
    margin: 0;
  }

  /* Navigation Tabs */
  .profile_navigation {
    display: flex;
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 0.5em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
    gap: 0.5em;
  }

  .nav_tab {
    flex: 1;
    padding: 0.75em 1em;
    border: 2px solid transparent;
    background: transparent;
    color: #666;
    font-weight: 700;
    font-size: 1em;
    cursor: pointer;
    border-radius: 0.4em;
    transition: all 0.2s ease;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .nav_tab.active {
    background-color: var(--primary-yellow);
    color: var(--ink-black);
    border: 2px solid var(--ink-black);
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
    transform: translateY(-2px);
  }

  .nav_tab:hover:not(.active) {
    background-color: #f5f5f5;
    color: var(--ink-black);
    border: 2px solid var(--ink-black);
  }

  /* Profile Content */
  .profile_content {
    min-height: 300px;
  }

  /* Article List */
  .article_list {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }

  .article_item_card {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 1.5rem;
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .article_item_card:hover {
    transform: translateY(-0.2em);
    box-shadow: 0.4em 0.4em 0 var(--ink-black);
  }

  .item_title {
    margin: 0 0 0.5rem;
    font-size: 1.3rem;
    font-weight: 700;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .item_title .link {
    color: var(--ink-black);
    text-decoration: none;
    transition: color 0.2s ease;
  }

  .item_title .link:hover {
    color: var(--accent-blue);
  }

  .item_meta {
    margin: 0 0 0.75rem;
    color: #666;
    font-size: 0.9rem;
  }

  .item_excerpt {
    margin: 0 0 0.75rem;
    color: var(--ink-black);
    line-height: 1.6;
  }

  .item_likes {
    margin: 0;
    color: var(--accent-red);
    font-weight: 700;
    font-size: 1rem;
  }

  /* Stats Row - Like and Comment */
  .stats_row {
    display: flex;
    gap: 1.5em;
    align-items: center;
    margin-top: 1em;
    padding-top: 1em;
    border-top: 2px solid rgba(0, 0, 0, 0.1);
  }

  .stat_item {
    display: flex;
    align-items: center;
    gap: 0.5em;
  }

  .stat_icon_wrapper {
    width: 2em;
    height: 2em;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: var(--border-stroke) solid var(--ink-black);
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
    flex-shrink: 0;
  }

  .like_stat .stat_icon_wrapper {
    background-color: var(--accent-red);
  }

  .comment_stat .stat_icon_wrapper {
    background-color: var(--accent-blue);
  }

  .favorite_stat .stat_icon_wrapper {
    background-color: var(--primary-yellow);
  }

  .stat_icon {
    width: 1.2em;
    height: 1.2em;
    stroke-width: 2.5;
    stroke: var(--paper-white);
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .like_stat .stat_icon {
    fill: var(--paper-white);
  }

  .favorite_stat .stat_icon {
    fill: white;
    stroke: white;
  }

  .stat_count {
    font-weight: 700;
    font-size: 1.1em;
    color: var(--ink-black);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  /* Avatar Styles */
  .avatar-section {
    display: flex;
    justify-content: center;
    margin-bottom: 0;
    flex-shrink: 0;
  }

  .user-avatar {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    object-fit: cover;
    border: var(--border-stroke) solid var(--ink-black);
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .user-avatar:hover {
    transform: scale(1.05);
    box-shadow: 0.4em 0.4em 0 var(--ink-black);
  }

  .avatar-placeholder {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    background-color: var(--primary-yellow);
    border: var(--border-stroke) solid var(--ink-black);
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .avatar-initial {
    font-size: 2rem;
    color: var(--ink-black);
    font-weight: 700;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  /* User Info Section */
  .user-info-section {
    flex: 1;
    min-width: 0;
  }

  .profile-title {
    font-size: 2em;
    font-weight: 700;
    color: var(--ink-black);
    margin: 0 0 0.5em 0;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .username-display {
    font-size: 1.3em;
    font-weight: 600;
    color: var(--accent-blue);
    margin: 0 0 1em 0;
  }

  .info-details {
    margin-top: 1em;
  }

  .info-item {
    margin: 0.5em 0;
    padding: 0.5em;
    background-color: #f8f9fa;
    border-left: 4px solid var(--accent-blue);
    border-radius: 0.3em;
    font-size: 0.95em;
  }

  .info-item strong {
    color: var(--ink-black);
    font-weight: 700;
  }

  .info-item-empty {
    color: #999;
    border-left-color: #ccc;
  }

  /* Empty State & About Section */
  .empty_state {
    text-align: center;
    padding: 3rem 1rem;
    color: #666;
    font-size: 1.1em;
  }

  .empty_state h3 {
    font-size: 1.5em;
    font-weight: 700;
    color: var(--ink-black);
    margin-bottom: 0.5em;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .empty_icon {
    width: 50px;
    height: 50px;
    stroke: currentColor;
    fill: none;
    stroke-width: 2;
    margin-bottom: 1rem;
    opacity: 0.5;
  }

  /* Buttons - Neobrutalism Style */
  .action-buttons-section {
    margin-top: 1.5em;
    display: flex;
    gap: 1em;
    justify-content: center;
    flex-wrap: wrap;
  }

  .back-button,
  .edit-button {
    padding: 0.75em 1.5em;
    background-color: var(--primary-yellow);
    color: var(--ink-black);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
    cursor: pointer;
    font-weight: 700;
    font-size: 1em;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.1s ease;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .back-button:hover,
  .edit-button:hover {
    background-color: var(--accent-blue);
    color: var(--paper-white);
    transform: translateY(-2px);
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
  }

  .back-button:active,
  .edit-button:active {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  .save-button {
    padding: 0.75em 1.5em;
    background-color: #4CAF50;
    color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
    cursor: pointer;
    font-weight: 700;
    font-size: 1em;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    transition: all 0.1s ease;
    text-transform: uppercase;
  }

  .save-button:hover {
    background-color: #45a049;
    transform: translateY(-2px);
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
  }

  .save-button:active {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  .cancel-button {
    padding: 0.75em 1.5em;
    background-color: var(--accent-red);
    color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
    cursor: pointer;
    font-weight: 700;
    font-size: 1em;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    transition: all 0.1s ease;
    text-transform: uppercase;
  }

  .cancel-button:hover {
    background-color: #d32f2f;
    transform: translateY(-2px);
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
  }

  .cancel-button:active {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  /* Logout Button */
  .action_button.logout_button {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75em 1em;
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    background-color: var(--paper-white);
    color: var(--ink-black);
    font-weight: 700;
    cursor: pointer;
    transition: all 0.1s ease;
    font-size: 0.9em;
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
  }

  .action_button.logout_button:hover {
    background-color: var(--accent-red);
    color: var(--paper-white);
    transform: translateY(-2px);
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
  }

  .action_button.logout_button:active {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  /* Form Styles */
  .edit-form {
    margin-top: 1.5em;
  }

  .form-group {
    margin-bottom: 1.5em;
  }

  .form-group label {
    display: block;
    margin-bottom: 0.5em;
    font-weight: 700;
    color: var(--ink-black);
    font-size: 1em;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .form-input,
  .form-textarea {
    width: 100%;
    padding: 0.75em 1em;
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    font-size: 1em;
    box-sizing: border-box;
    font-family: inherit;
    background-color: var(--paper-white);
    box-shadow: inset 0.1em 0.1em 0.2em rgba(0, 0, 0, 0.1);
    transition: all 0.2s ease;
  }

  .form-input:focus,
  .form-textarea:focus {
    outline: none;
    border-color: var(--accent-blue);
    box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.2), inset 0.1em 0.1em 0.2em rgba(0, 0, 0, 0.1);
  }

  .form-textarea {
    resize: vertical;
    min-height: 100px;
  }

  .edit-action-buttons {
    margin-top: 2em;
    display: flex;
    gap: 1em;
    flex-wrap: wrap;
  }

  /* Save Success/Error Messages */
  .save-error-message {
    margin-top: 1.5em;
    padding: 1em;
    background-color: #ffebee;
    border: var(--border-stroke) solid var(--accent-red);
    border-radius: 0.5em;
    color: #c62828;
    font-weight: 600;
    box-shadow: 0.2em 0.2em 0 var(--accent-red);
  }

  .save-success-message {
    margin-top: 1.5em;
    padding: 1em;
    background-color: #e8f5e9;
    border: var(--border-stroke) solid #4CAF50;
    border-radius: 0.5em;
    color: #2e7d32;
    font-weight: 600;
    box-shadow: 0.2em 0.2em 0 #4CAF50;
  }

  /* Avatar Management Section */
  .avatar-management-section {
    margin-top: 2em;
    padding-top: 2em;
    border-top: var(--border-stroke) solid #eee;
  }

  .section-title {
    font-size: 1.3em;
    font-weight: 700;
    color: var(--ink-black);
    margin: 0 0 1em 0;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  /* Responsive Design */
  @media (max-width: 768px) {
    .wrapper {
      padding: calc(80px + 1em) 0.5em 1em 0.5em;
    }

    .profile_header {
      padding: 1.5em;
    }

    .profile_header_content {
      flex-direction: column;
      gap: 1.5rem;
    }

    .profile_main_info {
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .profile_actions {
      width: 100%;
      justify-content: center;
    }

    .avatar-section {
      justify-content: center;
    }

    .user-info-section {
      width: 100%;
    }

    .action-buttons-section {
      justify-content: center;
    }

    .profile_navigation {
      flex-direction: column;
    }

    .nav_tab {
      width: 100%;
    }

    .article_list {
      gap: 1rem;
    }
  }

  @media (max-width: 480px) {
    .profile-title {
      font-size: 1.5em;
    }

    .username-display {
      font-size: 1.1em;
    }

    .user-avatar,
    .avatar-placeholder {
      width: 80px;
      height: 80px;
    }

    .back-button,
    .edit-button,
    .save-button,
    .cancel-button {
      width: 100%;
      justify-content: center;
    }

    .edit-action-buttons {
      flex-direction: column;
    }
  }
</style>
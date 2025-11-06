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
  import AvatarUpload from '$lib/components/others/AvatarUpload.svelte';
  import NotificationDropdown from '$lib/components/others/NotificationDropdown.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';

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

  // Favorite count cache
  let favoriteCounts = {};

  // Reference to AvatarUpload component instance
  let avatarUploadComponent = null;
  // Flag to mark if there's a new avatar to upload
  let hasNewAvatar = false;

  // Check if viewing own profile
  $: isOwnProfile = currentUser && user && (currentUser.user_id === user.user_id || currentUser.id === user.user_id);

  // Handle avatar URL
  function avatarUrl(url) {
    if (!url) return "/default-avatar.svg";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  // Login check and logout logic consistent with Navigation.svelte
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
      // Load data when switching to "My Articles"
      loadMyArticles();
    } else if (activeTab === 'liked') {
      // Load data when switching to "Liked Articles"
      loadLikedArticles();
    }
  }

  function plainExcerpt(html = '', max = 200) {
    try {
      // Create a temporary div element to decode HTML entities
      const div = document.createElement('div');
      div.innerHTML = String(html);
      // Get text content which will have entities decoded and tags removed
      const text = (div.textContent || div.innerText || '')
        .replace(/\s+/g, ' ')
        .trim();
      return text.length > max ? text.slice(0, max) + '...' : text;
    } catch {
      return '';
    }
  }

  // Load favorite count for a single article
  async function loadFavoriteCount(articleId) {
    try {
      const res = await http.get(urls.favorites.count(articleId));
      return res.count || 0;
    } catch {
      return 0;
    }
  }

  // Batch load favorite counts for articles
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
      // Get liked articles list
      const data = await http.get(urls.favorites.my({ sortBy: 'date' }));
      likedArticles = Array.isArray(data) ? data : [];
      // Load favorite counts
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
      // Need user info to ensure filtering
      if (!user) {
        await fetchUserProfile();
      }

      // If viewing own profile, use my=true; otherwise get all articles and filter
      const listUrl = isOwnProfile
        ? urls.articles.list({ my: true, sortBy: 'date' })
        : urls.articles.list({ sortBy: 'date' });

      const data = await http.get(listUrl);
      let items = Array.isArray(data) ? data : [];

      // Filter articles by this user
      const uid = user?.id || user?.user_id;
      const uname = user?.username;
      if (uid || uname) {
        items = items.filter((a) => (uid ? a.user_id === uid : (uname ? a.username === uname : false)));
      }
      myArticles = items;
      // Load favorite counts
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

      // Get userId from URL parameters
      const userId = $page.url.searchParams.get('userId');

      // First get current logged in user info
      try {
        currentUser = await http.get(urls.users.currentUser);
      } catch (err) {
        console.log('No logged in user or failed to get current user:', err);
        currentUser = null;
      }

      // Decide which user info to get based on userId
      if (userId) {
        // View other user's profile
        const response = await http.get(urls.users.getUserById(userId));
        user = response;
      } else {
        // View own profile, show error if not logged in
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
    // Adapt to new callback parameter format
    if (response.hasNewAvatar) {
      hasNewAvatar = true;
      // No need to update avatar URL immediately, wait to handle together when saving
    } else if (response.profilePicUrl || response.avatarUrl) {
      // Compatible with save-time upload scenario, directly set new avatar URL (don't call avatarUrl here)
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
    // Reset avatar upload component state
    if (avatarUploadComponent && avatarUploadComponent.selectedFile) {
      avatarUploadComponent.selectedFile = null;
      // Trigger internal cancel logic of component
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

      // Step 1: If there's a new avatar, upload it first
      let avatarResponse = null;
      if (hasNewAvatar && avatarUploadComponent && avatarUploadComponent.uploadAvatar) {
        avatarResponse = await avatarUploadComponent.uploadAvatar();
      }

      // Step 2: Save user profile
      // Create safe update data object, ensure no undefined values
      const updateData = {
        real_name: editForm.real_name || '',
        birthday: editForm.birthday || '',
        bio: editForm.bio || ''
      };

      const response = await http.put(urls.users.updateProfile, updateData);

      // Step 3: Safely update user data
      if (response) {
        user.real_name = response.real_name || '';
        user.birthday = response.birthday || '';
        user.bio = response.bio || '';
      }

      // Step 4: Handle avatar upload response
      if (avatarResponse) {
        handleAvatarUploadSuccess(avatarResponse);
      }

      // Reset state
      hasNewAvatar = false;
      saveSuccess = true;
      isEditing = false;

      setTimeout(() => {
        saveSuccess = false;
      }, 3000);
    } catch (err) {
      console.error('Failed to save profile:', err);
      // Safely get error message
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
                </div>

                {#if isOwnProfile}
                  <!-- Own profile: show both buttons -->
                  <div class="action-buttons-section">
                    <button type="button" class="edit-button" on:click={startEditing}>Edit Profile</button>
                    <a href="/" class="back-button">Back to Home</a>
                  </div>
                {:else}
                  <!-- Other's profile: show only back button, centered -->
                  <div class="action-buttons-section single-button">
                    <a href="/" class="back-button">Back to Home</a>
                  </div>
                {/if}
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

  /* Main Wrapper - Gradient Background like ArticleDetailPage */
  .wrapper {
    width: 100%;
    min-height: 100vh;
    background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: calc(100px + 2em) 1em 2em 1em;
    box-sizing: border-box;
  }

  .profile_container {
    max-width: 800px;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2em;
    animation: slideInFromTop 0.6s ease-out;
    margin: 0 auto;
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
    position: relative;
    z-index: 2;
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
    z-index: 9999;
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
    position: relative;
    z-index: 1;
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
    text-align: center;
  }

  /* When there's only one button, ensure perfect centering */
  .action-buttons-section.single-button {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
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
    display: inline-block;
    text-align: center;
    transition: all 0.1s ease;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin: 0.5em;
    vertical-align: middle;
  }

  /* Single button gets special treatment for perfect centering */
  .action-buttons-section.single-button .back-button {
    margin: 0.5em 0;
    display: block;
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

  @media (max-width: 1024px) {
    .wrapper {
      padding: calc(100px + 1.5em) 1em 1.5em 1em;
    }

    .profile_container {
      max-width: 90%;
    }

    .profile_header {
      padding: 1.8em;
    }

    .profile-title {
      font-size: 1.8em;
    }

    .username-display {
      font-size: 1.2em;
    }

    .user-avatar {
      width: 90px;
      height: 90px;
    }

    .item_title {
      font-size: 1.2rem;
    }

    .stat_icon_wrapper {
      width: 1.8em;
      height: 1.8em;
    }

    .stat_count {
      font-size: 1em;
    }

    .nav_tab {
      padding: 0.6em 0.8em;
      font-size: 0.95em;
    }
  }

  @media (max-width: 768px) {
    .wrapper {
      padding: calc(80px + 1em) 0.5em 1em 0.5em;
    }

    .profile_container {
      max-width: 95%;
    }

    .profile_header {
      padding: 1.2em;
      box-shadow: 0.4em 0.4em 0 var(--ink-black);
    }

    .profile_header_content {
      flex-direction: column;
      gap: 1.2rem;
      margin-bottom: 0.8rem;
      align-items: center;
    }

    .profile_main_info {
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 1.2rem;
      width: 100%;
    }

    .profile_actions {
      width: 100%;
      justify-content: center;
      flex-direction: row;
      gap: 0.5rem;
    }

    .avatar-section {
      justify-content: center;
      width: 100%;
    }

    .user-info-section {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .profile-title {
      font-size: 1.6em;
      text-align: center;
      width: 100%;
    }

    .username-display {
      font-size: 1.1em;
      text-align: center;
      width: 100%;
    }

    .user-avatar {
      width: 85px;
      height: 85px;
      box-shadow: 0.25em 0.25em 0 var(--ink-black);
      margin: 0 auto;
    }

    .info-details {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .info-item {
      font-size: 0.9em;
      padding: 0.4em;
      text-align: center;
      width: 100%;
      max-width: 90%;
      margin: 0.4em auto;
    }

    .action-buttons-section {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.8em;
      width: 100%;
    }

    .back-button,
    .edit-button {
      width: 90%;
      max-width: 300px;
      margin: 0.3em auto;
    }

    .profile_bio {
      padding: 0.8em;
      box-shadow: 0.15em 0.15em 0 var(--ink-black);
    }

    .bio_text {
      font-size: 0.9rem;
    }

    .profile_navigation {
      flex-direction: row;
      gap: 0.3em;
      padding: 0.4em;
      box-shadow: 0.4em 0.4em 0 var(--ink-black);
    }

    .nav_tab {
      padding: 0.6em 0.5em;
      font-size: 0.85em;
    }

    .article_list {
      gap: 1rem;
    }

    .article_item_card {
      padding: 1.2rem;
      box-shadow: 0.25em 0.25em 0 var(--ink-black);
    }

    .item_title {
      font-size: 1.1rem;
      margin-bottom: 0.4rem;
    }

    .item_meta {
      font-size: 0.85rem;
      margin-bottom: 0.6rem;
    }

    .item_excerpt {
      font-size: 0.9rem;
      margin-bottom: 0.6rem;
    }

    .stats_row {
      gap: 1.2em;
      padding-top: 0.8em;
      margin-top: 0.8em;
    }

    .stat_icon_wrapper {
      width: 1.6em;
      height: 1.6em;
    }

    .stat_icon {
      width: 1em;
      height: 1em;
    }

    .stat_count {
      font-size: 0.95em;
    }

    .empty_state {
      padding: 2rem 1rem;
      font-size: 1em;
    }

    .empty_state h3 {
      font-size: 1.3em;
    }

    .action_button.logout_button {
      padding: 0.6em 0.8em;
      font-size: 0.85em;
    }

    .edit-form {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .form-group {
      margin-bottom: 1.2em;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .form-group label {
      width: 100%;
      text-align: center;
    }

    .form-input,
    .form-textarea {
      padding: 0.6em 0.8em;
      font-size: 0.95em;
      width: 90%;
      margin: 0 auto;
    }

    .edit-action-buttons {
      margin-top: 1.5em;
      gap: 0.8em;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .save-button,
    .cancel-button {
      width: 90%;
      max-width: 300px;
      padding: 0.65em 1.2em;
      font-size: 0.95em;
      margin: 0 auto;
    }

    .avatar-management-section {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .section-title {
      text-align: center;
      width: 100%;
    }
  }

  @media (max-width: 480px) {
    .wrapper {
      padding: calc(70px + 0.8em) 0.3em 0.8em 0.3em;
    }

    .profile_container {
      max-width: 100%;
      gap: 1.5em;
    }

    .profile_header {
      padding: 1em;
      box-shadow: 0.3em 0.3em 0 var(--ink-black);
    }

    .profile_header_content {
      gap: 1rem;
      margin-bottom: 0.6rem;
      align-items: center;
    }

    .profile_main_info {
      gap: 1rem;
      width: 100%;
      align-items: center;
      justify-content: center;
    }

    .avatar-section {
      width: 100%;
      display: flex;
      justify-content: center;
    }

    .user-info-section {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .profile-title {
      font-size: 1.4em;
      margin-bottom: 0.4em;
      text-align: center;
      width: 100%;
    }

    .username-display {
      font-size: 1em;
      margin-bottom: 0.8em;
      text-align: center;
      width: 100%;
    }

    .user-avatar {
      width: 70px;
      height: 70px;
      box-shadow: 0.2em 0.2em 0 var(--ink-black);
      margin: 0 auto;
    }

    .info-details {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .info-item {
      font-size: 0.85em;
      padding: 0.4em;
      margin: 0.4em auto;
      text-align: center;
      width: 100%;
      max-width: 90%;
    }

    .action-buttons-section {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .back-button,
    .edit-button {
      width: 90%;
      max-width: none;
      padding: 0.6em 1.2em;
      font-size: 0.9em;
      margin: 0.3em auto;
      display: block;
    }

    .profile_bio {
      padding: 0.7em;
      margin-top: 0.8em;
      box-shadow: 0.15em 0.15em 0 var(--ink-black);
    }

    .bio_text {
      font-size: 0.85rem;
      line-height: 1.5;
    }

    .profile_navigation {
      padding: 0.3em;
      gap: 0.2em;
      box-shadow: 0.3em 0.3em 0 var(--ink-black);
    }

    .nav_tab {
      padding: 0.5em 0.4em;
      font-size: 0.75em;
    }

    .nav_tab.active {
      box-shadow: 0.1em 0.1em 0 var(--ink-black);
    }

    .article_list {
      gap: 0.8rem;
    }

    .article_item_card {
      padding: 1rem;
      box-shadow: 0.2em 0.2em 0 var(--ink-black);
    }

    .article_item_card:hover {
      transform: translateY(-0.1em);
      box-shadow: 0.3em 0.3em 0 var(--ink-black);
    }

    .item_title {
      font-size: 1rem;
      margin-bottom: 0.3rem;
    }

    .item_meta {
      font-size: 0.75rem;
      margin-bottom: 0.5rem;
    }

    .item_excerpt {
      font-size: 0.85rem;
      margin-bottom: 0.5rem;
      line-height: 1.5;
    }

    .stats_row {
      gap: 1em;
      padding-top: 0.7em;
      margin-top: 0.7em;
    }

    .stat_icon_wrapper {
      width: 1.5em;
      height: 1.5em;
      box-shadow: 0.1em 0.1em 0 var(--ink-black);
    }

    .stat_icon {
      width: 0.9em;
      height: 0.9em;
    }

    .stat_count {
      font-size: 0.9em;
    }

    .empty_state {
      padding: 1.5rem 0.8rem;
      font-size: 0.9em;
    }

    .empty_state h3 {
      font-size: 1.2em;
      margin-bottom: 0.4em;
    }

    .empty_icon {
      width: 40px;
      height: 40px;
      margin-bottom: 0.8rem;
    }

    .action_button.logout_button {
      padding: 0.5em 0.7em;
      font-size: 0.75em;
      box-shadow: 0.1em 0.1em 0 var(--ink-black);
    }

    .edit-form {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .form-group {
      margin-bottom: 1em;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .form-group label {
      font-size: 0.9em;
      margin-bottom: 0.4em;
      width: 100%;
      text-align: center;
    }

    .form-input,
    .form-textarea {
      padding: 0.5em 0.7em;
      font-size: 0.9em;
      width: 90%;
      margin: 0 auto;
    }

    .form-textarea {
      min-height: 80px;
    }

    .edit-action-buttons {
      margin-top: 1.2em;
      flex-direction: column;
      gap: 0.6em;
      width: 100%;
      align-items: center;
    }

    .save-button,
    .cancel-button {
      width: 90%;
      padding: 0.6em 1em;
      font-size: 0.9em;
      box-shadow: 0.15em 0.15em 0 var(--ink-black);
      margin: 0 auto;
    }

    .avatar-management-section {
      margin-top: 1.5em;
      padding-top: 1.5em;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .save-button:hover,
    .cancel-button:hover {
      box-shadow: 0.2em 0.2em 0 var(--ink-black);
    }

    .save-button:active,
    .cancel-button:active {
      transform: translate(0.15em, 0.15em);
    }

    .save-error-message,
    .save-success-message {
      margin-top: 1em;
      padding: 0.8em;
      font-size: 0.85em;
      box-shadow: 0.15em 0.15em 0 var(--ink-black);
    }

    .section-title {
      font-size: 1.1em;
      margin-bottom: 0.8em;
      text-align: center;
      width: 100%;
    }
  }
</style>
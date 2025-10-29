<script>
  import { onMount } from 'svelte';
    import { makeClient } from '$lib/js/http';
    const http = makeClient();
    import urls from '$lib/js/api-urls';
    import { PUBLIC_API_BASE_URL } from '$env/static/public';
    const API = PUBLIC_API_BASE_URL || 'http://localhost:3000/api';
  // 添加简单的用户登录检查函数
  function isLoggedIn() {
    try {
      return !!localStorage.getItem('token');
    } catch {
      return false;
    }
  }
  
  function getCurrentUsername() {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        // 简单模拟获取用户名
        return 'currentUser'; // 占位符
      }
      return null;
    } catch {
      return null;
    }
  }
  import Navigation from "$lib/components/Navigation.svelte";
  let articles = [];
  let loading = true;
  let error = null;
  let sortBy = 'time'; // 默认按时间排序

  onMount(async () => {
    await loadArticles();
  });

  async function loadArticles() {
    try {
      // 根据排序方式构建请求参数
      const params = new URLSearchParams();
      params.append('sort', sortBy);
      
      // 使用正确的方式调用articles.list函数或直接使用API基础URL
      const response = await http.get(`${API}/articles?${params}`);
      // 处理API响应格式，提取文章数据
      articles = Array.isArray(response.articles) ? response.articles : [];
    } catch (err) {
      console.error('Failed to load articles:', err);
      error = 'Failed to load articles';
      articles = []; // 出错时返回空数组，避免模板渲染错误
    } finally {
      loading = false;
    }
  }

  function handleSortChange(event) {
    sortBy = event.target.value;
    loadArticles();
  }
</script>

<svelte:head>
  <title>We Shall Pass - All Articles</title>
</svelte:head>

<Navigation />

<div class="container">
  <div class="user-info">
    {#if isLoggedIn()}
      <span>Welcome, {getCurrentUsername()}!</span>
      <a href="/profile">Profile</a>
      <a href="/articles/my">My Articles</a>
      <a href="/logout">Logout</a>
    {:else}
      <a href="/login">Login</a>
      <a href="/register">Register</a>
    {/if}
  </div>

  <h1>All Articles</h1>
  
  <!-- 排序选项 -->
  <div class="sort-options">
    <label for="sort">Sort by:</label>
    <select id="sort" bind:value={sortBy} on:change={handleSortChange}>
      <option value="time">Most Recent</option>
      <option value="likes">Most Liked</option>
    </select>
  </div>
  
  {#if loading}
    <p>Loading...</p>
  {:else if error}
    <p class="error">{error}</p>
  {:else}
    <div class="articles">
      {#each articles as article}
        <div class="article-card" on:click={() => window.location.href = `/articles/${article.article_id}`}>
          <h2>{article.title}</h2>
          <div class="article-meta">
            <div class="author-info">
              {#if article.profile_pic_url}
                <img src={article.profile_pic_url} alt={article.username} class="author-avatar" />
              {:else}
                <div class="avatar-placeholder">
                  <span class="avatar-initial">{article.username ? article.username.charAt(0).toUpperCase() : '?'}</span>
                </div>
              {/if}
              <span>{article.username || 'Unknown'}</span>
            </div>
            <span>{new Date(article.created_at).toLocaleDateString()}</span>
          </div>
        </div>
      {/each}
      {#if articles.length === 0}
        <p>No articles found.</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .container {
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
  }
  
  .user-info {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-bottom: 20px;
    flex-wrap: wrap;
  }
  
  h1 {
    text-align: center;
  }
  
  .sort-options {
    margin-bottom: 20px;
    text-align: center;
  }
  
  .sort-options select {
    padding: 8px;
    margin-left: 10px;
  }
  
  .articles {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  
  .article-card {
    border: 1px solid #ddd;
    padding: 15px;
    border-radius: 5px;
    cursor: pointer;
    transition: background-color 0.2s;
  }
  
  .article-card:hover {
    background-color: #f5f5f5;
  }
  
  .article-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 10px;
    color: #666;
  }
  
  .author-info {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  .author-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
  }
  
  .avatar-placeholder {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background-color: #e0e0e0;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  
  .avatar-initial {
    font-size: 14px;
    color: #999;
  }
  
  .error {
    color: red;
    text-align: center;
  }
</style>

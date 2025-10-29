<script>
  import { onMount } from 'svelte';
  import { makeClient } from '$lib/js/http';
  import urls from '$lib/js/api-urls';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';
  const API = PUBLIC_API_BASE_URL || 'http://localhost:3000/api';
  const http = makeClient();
  
  // 简单的用户登录检查
  function isLoggedIn() {
    try {
      return !!localStorage.getItem('token');
    } catch {
      return false;
    }
  }
  import Navigation from "$lib/components/Navigation.svelte";
  let articles = [];
  let loading = true;
  let error = null;

  onMount(async () => {
    // 确保用户已登录
    if (!isLoggedIn()) {
      window.location.href = '/login';
      return;
    }
    await loadMyArticles();
  });

  async function loadMyArticles() {
    try {
      // 使用正确的API端点
      const response = await http.get(`${API}/articles?my=true`);
      // 处理API响应格式，提取文章数据
      articles = Array.isArray(response.articles) ? response.articles : [];
    } catch (err) {
      console.error('Failed to load my articles:', err);
      error = 'Failed to load your articles';
      articles = [];
    } finally {
      loading = false;
    }
  }

  async function handleDelete(articleId) {
    if (confirm('Are you sure you want to delete this article?')) {
      try {
        await http.del(`${API}/articles/${articleId}`);
        // 从列表中移除已删除的文章
        articles = articles.filter(article => article.article_id !== articleId);
      } catch (err) {
        alert('Failed to delete article');
      }
    }
  }

  function handleEdit(articleId) {
    window.location.href = `/articles/${articleId}/edit`;
  }

  function createNewArticle() {
    window.location.href = '/articles/new';
  }
</script>

<svelte:head>
  <title>My Articles</title>
</svelte:head>

<Navigation />

<div class="container">
  <h1>My Articles</h1>
  
  <!-- 新建文章按钮 -->
  <button class="new-article-button" on:click={createNewArticle}>
    New Article
  </button>
  
  {#if loading}
    <p>Loading...</p>
  {:else if error}
    <p class="error">{error}</p>
  {:else}
    <div class="articles">
      {#each articles as article}
        <div class="article-card">
          <h2><a href={`/articles/${article.article_id}`}>{article.title}</a></h2>
          <div class="article-meta">
            <span>{new Date(article.created_at).toLocaleDateString()}</span>
            {#if article.updated_at && article.updated_at !== article.created_at}
              <span>Updated: {new Date(article.updated_at).toLocaleDateString()}</span>
            {/if}
          </div>
          <div class="article-actions">
            <button class="edit-button" on:click={() => handleEdit(article.article_id)}>Edit</button>
            <button class="delete-button" on:click={() => handleDelete(article.article_id)}>Delete</button>
          </div>
        </div>
      {/each}
      {#if articles.length === 0}
        <p>You haven't written any articles yet.</p>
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
  
  h1 {
    text-align: center;
  }
  
  .new-article-button {
    display: block;
    margin: 20px auto;
    padding: 10px 20px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .new-article-button:hover {
    background-color: #45a049;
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
  }
  
  .article-card h2 {
    margin-top: 0;
  }
  
  .article-card a {
    text-decoration: none;
    color: #333;
  }
  
  .article-card a:hover {
    color: #4CAF50;
  }
  
  .article-meta {
    margin: 10px 0;
    color: #666;
    display: flex;
    gap: 15px;
  }
  
  .article-actions {
    display: flex;
    gap: 10px;
    margin-top: 15px;
  }
  
  .edit-button, .delete-button {
    padding: 5px 10px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .edit-button {
    background-color: #2196F3;
    color: white;
  }
  
  .edit-button:hover {
    background-color: #0b7dda;
  }
  
  .delete-button {
    background-color: #f44336;
    color: white;
  }
  
  .delete-button:hover {
    background-color: #da190b;
  }
  
  .error {
    color: red;
    text-align: center;
  }
</style>
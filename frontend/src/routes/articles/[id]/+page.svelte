<!-- 文章详情页 -->
<script>
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import LikeButton from "$lib/components/LikeButton.svelte";
  import CommentSection from "$lib/components/CommentSection.svelte";
  export let data;
  let { article, comments } = data;
  let showComments = true; // 控制评论显示/隐藏
  
  // 简单的用户登录检查，替代不存在的user store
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
        // 简单模拟获取用户名（实际应该解析JWT token）
        return 'currentUser'; // 占位符，实际应用中应该从token中解析
      }
      return null;
    } catch {
      return null;
    }
  }

  // 局部刷新：重新获取当前文章的评论列表并更新到 comments
  async function refreshComments() {
    try {
      const res = await fetch(`${PUBLIC_API_BASE_URL}/comments/${article.article_id}`, { credentials: "include" });
      if (res.ok) {
        const response = await res.json();
        comments = response.code === "SUCCESS" && response.comments ? response.comments : [];
      } else {
        console.error("Failed to refresh comments:", res.status);
      }
    } catch (e) {
      console.error("Error refreshing comments:", e);
    }
  }

  // 格式化日期
  function formatDate(dt) {
    return new Date(dt).toLocaleString();
  }

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");
  
  // 判断当前用户是否可以编辑/删除文章
  $: canEditDelete = isLoggedIn() && getCurrentUsername() === article.username;
  
  // 跳转到编辑页面
  function goEdit() {
    window.location.href = `/articles/${article.article_id}/edit`;
  }
  
  // 删除文章
  async function deleteArticle() {
    if (!confirm("Are you sure you want to delete this article? This will also delete all associated comments.")) return;
    try {
      const res = await fetch(`${PUBLIC_API_BASE_URL}/articles/${article.article_id}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (res.ok) {
        window.location.href = "/articles/my";
      } else {
        alert("Delete failed");
      }
    } catch (e) {
      alert("Delete failed");
    }
  }
</script>

<svelte:head>
  <title>{article?.title || "Article"}</title>
</svelte:head>

<article class="article">
  <h1 class="text-2xl font-bold">{article.title}</h1>
  <div class="author-info">
    <!-- 作者头像 -->
    {#if article.avatar}
      <img src="{BASE}{article.avatar}" alt="{article.username}" class="author-avatar" />
    {:else}
      <div class="avatar-placeholder">
        <span class="avatar-initial">{article.username ? article.username.charAt(0).toUpperCase() : '?'}</span>
      </div>
    {/if}
    <div class="author-meta">
      <span class="author-name">By <strong>{article.username}</strong></span>
      <span class="publish-date">{formatDate(article.created_at)}</span>
      {#if article.updated_at && article.updated_at !== article.created_at}
        <span class="update-date">Updated: {formatDate(article.updated_at)}</span>
      {/if}
    </div>
  </div>

  {#if article.header_image}
    <img src="{BASE}{article.header_image}" alt="Article header" class="header-img" />
  {/if}

  <div class="content">{@html article.content}</div>

  <div class="actions">
    <LikeButton articleId={article.article_id} />   <!-- 点赞功能 -->
    {#if canEditDelete}                         <!-- 编辑/删除按钮展示控制 -->
      <button class="btn secondary" on:click={goEdit}>Edit</button>
      <button class="btn danger" on:click={deleteArticle}>Delete</button>
    {/if}
  </div>
</article>

<hr />

<!-- 评论区域 -->
<div class="comments-section">
  <div class="comments-header">
    <h2>Comments</h2>
    <button class="toggle-comments-btn" on:click={() => showComments = !showComments}>
      {showComments ? 'Hide Comments' : 'Show Comments'}
    </button>
  </div>
  
  {#if showComments}
    <CommentSection articleId={article.article_id} {comments} on:refresh={refreshComments} />
  {:else}
    <p class="comments-hidden">Comments are hidden. Click the button above to show them.</p>
  {/if}
</div>

<style>
  .article {
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
  }
  
  .author-info {
    display: flex;
    align-items: center;
    gap: 15px;
    margin-bottom: 20px;
    color: #666;
  }
  
  .author-avatar {
    width: 50px;
    height: 50px;
    border-radius: 50%;
  }
  
  .avatar-placeholder {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background-color: #e0e0e0;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  
  .avatar-initial {
    font-size: 24px;
    color: #999;
  }
  
  .author-meta {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  
  .header-img {
    width: 100%;
    max-height: 400px;
    object-fit: cover;
    margin: 20px 0;
    border-radius: 8px;
  }
  
  .content {
    line-height: 1.7;
    margin: 20px 0;
  }
  
  .content :global(img) {
    max-width: 100%;
  }
  
  .actions {
    margin: 20px 0;
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  
  .btn {
    padding: 8px 16px;
    border-radius: 4px;
    border: none;
    cursor: pointer;
    font-size: 14px;
  }
  
  .btn.secondary {
    background: #2196F3;
    color: white;
  }
  
  .btn.danger {
    background: #f44336;
    color: white;
  }
  
  .comments-section {
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
  }
  
  .comments-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }
  
  .toggle-comments-btn {
    padding: 8px 16px;
    background-color: #f0f0f0;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .comments-hidden {
    text-align: center;
    color: #666;
    padding: 20px;
    background-color: #f9f9f9;
    border-radius: 4px;
  }
</style>

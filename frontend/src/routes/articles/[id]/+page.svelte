<!-- 文章详情页（完整版） -->
<script>
  /* ===================== 原顶部逻辑 ===================== */
  import { page } from "$app/stores";
  import LikeButton from "$lib/components/LikeButton.svelte";
  import Comment from "$lib/components/Comment.svelte";
  import ConfirmDialog from "$lib/components/ConfirmDialog.svelte";
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import FavoriteButton from "$lib/components/FavoriteButton.svelte";
  import TagList from "$lib/components/TagList.svelte";

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");
  
  // 确保URL格式正确，避免重复拼接BASE URL
  function getFullUrl(url) {
    if (!url) return '';
    // 如果已经是完整URL，则直接使用
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    // 否则拼接BASE URL
    return BASE + url;
  }

  let art = null;
  let comments = [];
  let commentTree = [];
  let newComment = "";
  let replyTo = null;
  let loading = true;
  let user = null;
  
  // 新增：用于自定义确认对话框的状态
  let showConfirmDialog = false;
  let commentToDelete = null;
  let actionType = null; // 'delete_comment' 或 'delete_article'

  // 新增：响应式权限判断（作者或管理员显示编辑/删除）
  $: canEditDelete = user && art && (user.id === art.user_id || user.isAdmin);

  // 修正：解析本地token键名为 'token'（之前可能使用了'jwt'）
  function getCurrentUser() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload; // { id, username, isAdmin }
    } catch {
      return null;
    }
  }

  async function loadData() {
    // 新增：使用统一urls/http加载文章与评论
    const id = $page.params.id;
    try {
      const [artRes, comRes] = await Promise.all([
        http.get(urls.articles.detail(id)),
        http.get(urls.comments.list(id))
      ]);
      art = artRes;
      // 后端已返回树结构（children），无需再前端树化
      commentTree = Array.isArray(comRes) ? comRes : [];
    } catch (e) {
      console.error("Load article failed:", e);
    } finally {
      loading = false; // 新增：确保loading在finally里复位
    }
  }

  // 删除文章功能已迁移到confirmDeleteAction中，通过showDeleteArticleConfirmation触发

  // 新增：跳转编辑页
  function goEdit() {
    if (!canEditDelete) return;
    window.location.href = `/articles/${art.article_id}/edit`;
  }

  async function postComment() {
    if (!newComment.trim()) return;
    const id = art.article_id;
    try {
      await http.post(urls.comments.create(id), {
        content: newComment,
        parent_id: replyTo
      });
      newComment = "";
      replyTo = null;
      await loadData();
    } catch {
      alert("Failed to post comment");
    }
  }

  // 新增：显示确认对话框
  function showDeleteConfirmation(commentId) {
    commentToDelete = commentId;
    actionType = 'delete_comment';
    showConfirmDialog = true;
  }
  
  // 新增：显示删除文章确认对话框
  function showDeleteArticleConfirmation() {
    if (!canEditDelete) return;
    actionType = 'delete_article';
    showConfirmDialog = true;
  }
  
  // 新增：确认删除操作
  async function confirmDeleteAction() {
    try {
      if (actionType === 'delete_comment' && commentToDelete) {
        console.log("Executing comment delete operation, comment ID:", commentToDelete);
        await http.del(urls.comments.remove(commentToDelete));
        await loadData();
        commentToDelete = null;
      } else if (actionType === 'delete_article' && canEditDelete) {
        console.log("Executing article delete operation, article ID:", art.article_id);
        await http.del(urls.articles.remove(art.article_id));
        window.location.href = "/articles";
      }
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Delete failed");
    }
  }
  
  // 新增：取消删除操作
  function cancelDeleteAction() {
    console.log("User cancelled delete operation, action type:", actionType);
    commentToDelete = null;
    actionType = null;
  }

  function formatDate(dt) {
    return new Date(dt).toLocaleString();
  }

  /* 生命周期 */
  onMount(async () => {
    user = getCurrentUser();
    await loadData();
  });

  /* ===================== 原底部动作增强 ===================== */
  export function enhanceImages(node) {
    try {
      node.querySelectorAll("img").forEach((img) => {
        img.loading = "lazy";
        img.style.maxWidth = "100%";
        img.style.height = "auto";
      });
    } catch {}
    return { destroy() {} };
  }
</script>

<svelte:head>
  <title>{art ? art.title : "Article Details"}</title>
</svelte:head>

{#if loading}
  <p>Loading article…</p>
{:else if art}
  <article class="article">
    <h1>{art.title}</h1>
    <p class="meta">
      By <a href="/users/{art.user_id}" class="author-link"><strong>{art.username}</strong></a> · {formatDate(art.created_at)}
    </p>

    {#if art.header_image}
      <img src="{getFullUrl(art.header_image)}" alt="" class="header-img" />
    {/if}

    <div class="content" use:enhanceImages>{@html art.content}</div>

    <!-- 新增：标签展示 -->
    <div class="article-tags">
      <TagList articleId={art.article_id} />
    </div>

    <div class="actions">
      <LikeButton articleId={art.article_id} />
      <FavoriteButton articleId={art.article_id} />
      {#if canEditDelete}
        <button class="secondary" on:click={goEdit}>Edit</button>
        <button class="danger" on:click={showDeleteArticleConfirmation}>Delete</button>
      {/if}
    </div>

    <!-- 评论区域 -->
    <section class="comments">
      <h2>Comments</h2>

      {#if user}
        <div class="comment-box">
          <textarea
            bind:value={newComment}
            placeholder={replyTo ? "Write a reply…" : "Write a comment…"}
            rows="3"
          />
          <div class="comment-buttons">
            <button class="primary" on:click={postComment}>Post</button>
            <!-- {#if replyTo}
              <button class="secondary" on:click={() => (replyTo = null)}>Cancel Reply</button>
            {/if} -->
          </div>
        </div>
      {:else}
        <p><a href="/login">Login</a> to leave a comment.</p>
      {/if}

      <div class="comment-tree">
        {#each commentTree as c}
          <Comment
            {c}
            {user}
            {art}
            on:reply={(e) => (replyTo = e.detail)}
            on:delete={(e) => showDeleteConfirmation(e.detail)}
          />
        {/each}
      </div>
      
      <!-- 新增：自定义确认对话框 -->
      <ConfirmDialog
        bind:isOpen={showConfirmDialog}
        title={actionType === 'delete_article' ? "Confirm Delete Article" : "Confirm Delete Comment"}
        message={actionType === 'delete_article' ? "Are you sure you want to delete this article? This action cannot be undone." : "Delete this comment?"}
        confirmText="Confirm"
        cancelText="Cancel"
        on:confirm={confirmDeleteAction}
        on:cancel={cancelDeleteAction}
      />
    </section>
  </article>
{/if}

<nav class="page-nav">
  <a href="/articles">← Back to Articles</a>
  <a href="/">Home</a>
</nav>

<style>
  .article {
    max-width: 800px;
    margin: 0 auto;
  }
  .meta {
    color: #666;
    margin-bottom: 1.5rem;
  }
  
  .author-link {
    color: inherit;
    text-decoration: none;
    transition: color 0.2s ease;
  }
  
  .author-link:hover {
    color: #3b82f6;
    text-decoration: underline;
  }
  .header-img {
    width: 100%;
    height: auto;
    object-fit: contain;
    margin: 1rem 0;
  }
  .content {
    line-height: 1.7;
    margin: 2rem 0;
  }
  .actions {
    margin: 2rem 0;
    display: flex;
    gap: 0.5rem;
  }
  .btn {
    padding: 0.4rem 0.8rem;
    border-radius: 4px;
    border: none;
    cursor: pointer;
  }
  .btn.secondary {
    background: #ddd;
    color: #000;
  }
  .btn.danger {
    background: #d33;
    color: #fff;
  }
  .comments {
    margin-top: 3rem;
    border-top: 2px solid #eee;
    padding-top: 2rem;
  }
  .comment-box textarea {
    width: 100%;
    padding: 0.5rem;
    resize: vertical;
  }
  .comment-buttons {
    margin-top: 0.5rem;
    display: flex;
    gap: 0.5rem;
  }
  button.primary {
    background: #06c;
    color: #fff;
    border: none;
    padding: 0.4rem 1rem;
    border-radius: 4px;
    cursor: pointer;
  }
  .page-nav {
    margin-bottom: 1rem;
  }
  .page-nav a {
    color: #06c;
    margin-right: 8px;
    text-decoration: none;
  }
  .page-nav a:hover {
    text-decoration: underline;
  }
  button.secondary {
    background: #ddd;
    color: #000;
    border: none;
    padding: 0.4rem 1rem;
    border-radius: 4px;
    cursor: pointer;
    margin-left: 0.5rem;
  }
  button.danger {
    background: #e74c3c;
    color: #fff;
    border: none;
    padding: 0.4rem 1rem;
    border-radius: 4px;
    cursor: pointer;
    margin-left: 0.5rem;
  }
  .comment-tree {
    margin-top: 2rem;
  }
  .article-tags {
    margin: 1rem 0;
  }
</style>

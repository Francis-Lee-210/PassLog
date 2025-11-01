<!-- +page.svelte  文章详情页 -->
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

  const http = makeClient();
  const id = $page.params.id;
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  let art = null;
  let comments = [];
  let commentTree = [];
  let newComment = "";
  let replyTo = null;
  let loading = true;
  let user = null;

  /* 确认对话框状态 */
  let showConfirmDialog = false;
  let commentToDelete = null;
  let actionType = null; // 'delete_comment' | 'delete_article'

  /* 权限计算 */
  $: canEditDelete = user && art && (user.id === art.user_id || user.isAdmin);

  /* 解析 token */
  function getCurrentUser() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      return JSON.parse(atob(token.split(".")[1])); // {id,username,isAdmin}
    } catch {
      return null;
    }
  }

  /* 加载文章 + 评论 */
  async function loadData() {
    try {
      const [artRes, comRes] = await Promise.all([
        http.get(urls.articles.detail(id)),
        http.get(urls.comments.list(id))
      ]);
      art = artRes;
      comments = Array.isArray(comRes) ? comRes : [];
      commentTree = buildTree(comments);
    } catch (e) {
      console.error("Load article failed:", e);
    } finally {
      loading = false;
    }
  }

  /* 构造评论树 */
  function buildTree(flat) {
    const map = {};
    const roots = [];
    flat.forEach((c) => (map[c.comment_id] = { ...c, replies: [] }));
    flat.forEach((c) => {
      if (c.parent_id) map[c.parent_id]?.replies.push(map[c.comment_id]);
      else roots.push(map[c.comment_id]);
    });
    return roots;
  }

  /* 发表评论 */
  async function postComment() {
    if (!newComment.trim()) return;
    try {
      await http.post(urls.comments.create(art.article_id), {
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

  /* 编辑 / 删除 按钮 */
  function goEdit() {
    if (!canEditDelete) return;
    window.location.href = `/articles/${art.article_id}/edit`;
  }
  function showDeleteConfirmation(commentId) {
    commentToDelete = commentId;
    actionType = "delete_comment";
    showConfirmDialog = true;
  }
  function showDeleteArticleConfirmation() {
    if (!canEditDelete) return;
    actionType = "delete_article";
    showConfirmDialog = true;
  }
  async function confirmDeleteAction() {
    try {
      if (actionType === "delete_comment" && commentToDelete) {
        await http.del(urls.comments.remove(commentToDelete));
        await loadData();
        commentToDelete = null;
      } else if (actionType === "delete_article" && canEditDelete) {
        await http.del(urls.articles.remove(art.article_id));
        window.location.href = "/articles";
      }
    } catch (e) {
      console.error("删除失败:", e);
      alert("删除失败");
    }
  }
  function cancelDeleteAction() {
    commentToDelete = null;
    actionType = null;
  }

  /* 工具 */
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
  <title>{art ? art.title : "文章详情"}</title>
</svelte:head>

{#if loading}
  <p>Loading article…</p>
{:else if art}
  <article class="article">
    <h1>{art.title}</h1>
    <p class="meta">
      By <strong>{art.username}</strong> · {formatDate(art.created_at)}
    </p>

    {#if art.header_image}
      <img src="{BASE}{art.header_image}" alt="" class="header-img" />
    {/if}

    <div class="content" use:enhanceImages>{@html art.content}</div>

    <div class="actions">
      <LikeButton articleId={art.article_id} />
      <FavoriteButton articleId={art.article_id} />
      {#if canEditDelete}
        <button class="secondary" on:click={goEdit}>Edit</button>
        <button class="danger" on:click={showDeleteArticleConfirmation}>Delete</button>
      {/if}
    </div>

    <!-- 评论区 -->
    <section class="comments">
      <h2>Comments ({comments.length})</h2>

      {#if user}
        <div class="comment-box">
          <textarea
            bind:value={newComment}
            placeholder={replyTo ? "Write a reply…" : "Write a comment…"}
            rows="3"
          />
          <div class="comment-buttons">
            <button class="primary" on:click={postComment}>Post</button>
            {#if replyTo}
              <button class="secondary" on:click={() => (replyTo = null)}>Cancel Reply</button>
            {/if}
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

      <!-- 确认对话框 -->
      <ConfirmDialog
        bind:isOpen={showConfirmDialog}
        title={actionType === "delete_article" ? "确认删除文章" : "确认删除评论"}
        message={actionType === "delete_article"
          ? "确定删除这篇文章吗？此操作不可恢复。"
          : "Delete this comment?"}
        confirmText="确认"
        cancelText="取消"
        on:confirm={confirmDeleteAction}
        on:cancel={cancelDeleteAction}
      />
    </section>
  </article>
{/if}

<nav class="page-nav">
  <a href="/articles">← 返回文章列表</a>
  <a href="/">首页</a>
</nav>

<style>
  .article {
    max-width: 800px;
    margin: 0 auto;
  }
  .meta {
    color: #666;
  }
  .header-img {
    width: 100%;
    max-height: 400px;
    object-fit: cover;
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
  button.primary {
    background: #06c;
    color: #fff;
    border: none;
    padding: 0.4rem 1rem;
    border-radius: 4px;
    cursor: pointer;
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
  .comment-tree {
    margin-top: 2rem;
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
</style>

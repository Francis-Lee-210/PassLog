<!-- 文章详情页（完整版） -->
<script>
  import { page } from "$app/stores";
  import LikeButton from "$lib/components/LikeButton.svelte"; // 新增：点赞组件
  import Comment from "$lib/components/Comment.svelte";        // 保留：评论组件
  import ConfirmDialog from "$lib/components/ConfirmDialog.svelte"; // 新增：自定义确认对话框组件
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";                // 新增：统一HTTP封装（自动带token）
  import urls from "$lib/js/api-urls.js";                      // 新增：集中URL管理
  import { PUBLIC_API_BASE_URL } from "$env/static/public";    // 新增：环境变量API基地址

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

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
      comments = Array.isArray(comRes) ? comRes : [];
      commentTree = buildTree(comments);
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

  function buildTree(flat) {
    const map = {};
    const roots = [];
    flat.forEach((c) => {
      map[c.comment_id] = { ...c, replies: [] };
    });
    flat.forEach((c) => {
      if (c.parent_id) {
        map[c.parent_id]?.replies.push(map[c.comment_id]);
      } else {
        roots.push(map[c.comment_id]);
      }
    });
    return roots;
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
        console.log("执行评论删除操作，评论ID:", commentToDelete);
        await http.del(urls.comments.remove(commentToDelete));
        await loadData();
        commentToDelete = null;
      } else if (actionType === 'delete_article' && canEditDelete) {
        console.log("执行文章删除操作，文章ID:", art.article_id);
        await http.del(urls.articles.remove(art.article_id));
        window.location.href = "/articles";
      }
    } catch (error) {
      console.error("删除失败:", error);
      alert("删除失败");
    }
  }
  
  // 新增：取消删除操作
  function cancelDeleteAction() {
    console.log("用户取消了删除操作，操作类型:", actionType);
    commentToDelete = null;
    actionType = null;
  }

  // 生命周期
  onMount(async () => {
    user = getCurrentUser();
    await loadData();
  });

  function formatDate(dt) {
    return new Date(dt).toLocaleString();
  }
</script>

<svelte:head>
  <title>{art?.title || "Article"}</title>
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

    <div class="content">{@html art.content}</div>

    <div class="actions">
      <LikeButton articleId={art.article_id} />   <!-- 保留点赞 -->
      {#if canEditDelete}                         <!-- 新增：编辑/删除按钮展示控制 -->
        <button class="secondary" on:click={goEdit}>Edit</button>
          <button class="danger" on:click={showDeleteArticleConfirmation}>Delete</button>
      {/if}
    </div>

    <!-- 评论区域 -->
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
      
      <!-- 新增：自定义确认对话框 -->
      <ConfirmDialog
        bind:isOpen={showConfirmDialog}
        title={actionType === 'delete_article' ? "确认删除文章" : "确认删除评论"}
        message={actionType === 'delete_article' ? "确定删除这篇文章吗？此操作不可恢复。" : "Delete this comment?"}
        confirmText="确认"
        cancelText="取消"
        on:confirm={confirmDeleteAction}
        on:cancel={cancelDeleteAction}
      />
    </section>
  </article>
{/if}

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
    background: #0066cc;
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
  .comment-tree {
    margin-top: 2rem;
  }
</style>

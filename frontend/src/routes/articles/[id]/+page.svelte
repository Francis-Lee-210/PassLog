<!-- 文章详情页（完整版） -->
<script>
  import { page } from "$app/stores";
  import LikeButton from "$lib/components/LikeButton.svelte";
  import Comment from "$lib/components/Comment.svelte";
  import { onMount } from "svelte";

  let art = null;
  let comments = []; // 扁平原始数据
  let commentTree = []; // 树形结构
  let newComment = "";
  let replyTo = null; // 当前回复的评论 id
  let loading = true;
  let user = null; // 当前登录用户

  /* ---------------- 生命周期 ---------------- */
  onMount(async () => {
    user = await getCurrentUser(); // 解析 JWT
    await loadData();
  });

  /* ---------------- 数据加载 ---------------- */
  async function loadData() {
    const id = $page.params.id;
    const [artRes, comRes] = await Promise.all([
      fetch(`${import.meta.env.VITE_API_BASE_URL}/articles/${id}`),
      fetch(`${import.meta.env.VITE_API_BASE_URL}/articles/${id}/comments`)
    ]);
    art = await artRes.json();
    comments = await comRes.json();
    commentTree = buildTree(comments);
    loading = false;
  }

  /* ---------------- JWT 解析 ---------------- */
  async function getCurrentUser() {
    const token = localStorage.getItem("jwt");
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload; // { id, username, isAdmin, ... }
    } catch {
      return null;
    }
  }

  /* ---------------- 构建评论树 ---------------- */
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

  /* ---------------- 发表/回复评论 ---------------- */
  async function postComment() {
    if (!newComment.trim()) return;
    const res = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/articles/${art.article_id}/comments`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage.getItem("jwt")
        },
        body: JSON.stringify({
          content: newComment,
          parent_id: replyTo
        })
      }
    );
    if (res.ok) {
      newComment = "";
      replyTo = null;
      await loadData();
    } else {
      alert("Failed to post comment");
    }
  }

  /* ---------------- 删除评论 ---------------- */
  async function deleteComment(commentId) {
    if (!confirm("Delete this comment?")) return;
    const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/articles/comments/${commentId}`, {
      method: "DELETE",
      headers: {
        Authorization: "Bearer " + localStorage.getItem("jwt")
      }
    });
    if (res.ok) await loadData();
    else alert("Delete failed");
  }

  /* ---------------- 工具 ---------------- */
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
      <img src="{import.meta.env.VITE_API_BASE_URL}{art.header_image}" alt="" class="header-img" />
    {/if}

    <div class="content">{@html art.content}</div>

    <div class="actions">
      <LikeButton articleId={art.article_id} />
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
            on:delete={(e) => deleteComment(e.detail)}
          />
        {/each}
      </div>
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
  }
  .comment-tree {
    margin-top: 2rem;
  }
</style>

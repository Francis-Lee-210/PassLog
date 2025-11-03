<script>
  import { createEventDispatcher } from "svelte";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  import urls from "$lib/js/api-urls.js";
  import { makeClient } from "$lib/js/http.js";

  export let c, user, art; // c means comment
  const dispatch = createEventDispatcher();
  const http = makeClient();

  let working = false;
  let error = "";

  async function toggleLike() {
    working = true;
    try {
      const liked = !!c.liked_by_current_user; // 判断是否当前用户已经点赞
      const endpoint = liked
        ? urls.comments.unlike(c.comment_id)
        : urls.comments.like(c.comment_id); // 如果点赞，点击就是取消点赞，反之点赞

      if (liked) {
        await http.del(endpoint);
      } else {
        await http.post(endpoint, {});
      }

      // 乐观更新 UI， 在接口返回成功后立即更新 UI，让用户看到即时反馈，而无需等待重新拉取数据
      c.liked_by_current_user = !liked;  
      const next = (c.like_count ?? 0) + (liked ? -1 : 1);
      c.like_count = next < 0 ? 0 : next;
    } catch (err) {
      if (err?.status === 401) {
        error = "Please sign in first";
      } else {
        error = err?.message || "Unknown error";
      }
    } finally {
      working = false;
    }
  }

  // 新增：统一头像URL（移除/api前缀；支持http/https；默认头像降级）
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  function avatarUrl(url) {
    if (!url) return "/default-avatar.svg"; // 默认头像SVG文件
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  // 修复：使用 c.profile_pic_url 作为头像字段（之前可能误用 c.avatar）
  // 展示删除按钮（只有评论作者或文章作者才有删除按钮，其他用户不展示）
  $: canDelete = user && (user.id === c.user_id || user.id === art.user_id);
</script>

<div class="comment">
  <div class="header">
    <a href={`/users/${c.user_id}`} class="user-link">
      <img src={avatarUrl(c.profile_pic_url)} alt={c.username} class="avatar" />
    </a>
    <div>
      <a href={`/users/${c.user_id}`} class="user-link">
        <strong>{c.username}</strong>
      </a>
      <span class="time">{new Date(c.created_at).toLocaleString()}</span>
    </div>
  </div>

  <div class="body">{@html c.content}</div>

  <div class="actions">
    <button on:click={toggleLike} disabled={working}>
      👍 {c.like_count ?? 0}
    </button>
    <button class="link" on:click={() => dispatch("reply", c.comment_id)}>Reply</button>
    {#if canDelete}
      <button class="link danger" on:click={() => dispatch("delete", c.comment_id)}>Delete</button>
    {/if}
  </div>

  {#if c.children?.length}
    <div class="replies">
      {#each c.children as r}
        <svelte:self c={r} {user} {art} on:reply on:delete />
      {/each}
    </div>
  {/if}
</div>

<style>
  .comment {
    margin: 1rem 0;
    border-left: 3px solid #ccc;
    padding-left: 1rem;
  }
  
  .user-link {
    color: inherit;
    text-decoration: none;
    transition: color 0.2s ease;
  }
  
  .user-link:hover {
    color: #3b82f6;
  }
  
  .user-link:hover strong {
    text-decoration: underline;
  }
  .header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
  }
  .time {
    color: #666;
    font-size: 0.8rem;
    margin-left: 0.5rem;
  }
  .body {
    margin: 0.5rem 0;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
  }
  .link {
    background: none;
    border: none;
    color: #0066cc;
    cursor: pointer;
    font-size: 0.9rem;
  }
  .link:hover {
    text-decoration: underline;
  }
  .danger {
    color: #d33;
  }
  .replies {
    margin-left: 2rem;
  }
</style>

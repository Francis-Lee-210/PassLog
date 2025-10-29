<script>
  import { createEventDispatcher } from "svelte";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  
  export let c, user, art;
  const dispatch = createEventDispatcher();
  
  // 新增：统一头像URL（移除/api前缀；支持http/https；默认头像降级）
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");
  function avatarUrl(url) {
    if (!url) return "/default-avatar.png"; // 建议在 frontend/static/ 添加该文件，避免404
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
  }
  
  // 修复：使用 c.profile_pic_url 作为头像字段（之前可能误用 c.avatar）
  // 新增：删除权限（评论作者或文章作者可删除）
  $: canDelete = user && (user.id === c.user_id || user.id === art.user_id);
</script>

<div class="comment">
  <div class="header">
    <img src={avatarUrl(c.profile_pic_url || c.avatar)} alt="" class="avatar" />
    <div>
      <strong>{c.username}</strong>
      <span class="time">{new Date(c.created_at).toLocaleString()}</span>
    </div>
  </div>

  <div class="body">{@html c.content}</div>

  <div class="actions">
    <button class="link" on:click={() => dispatch("reply", c.comment_id)}>Reply</button>
    {#if canDelete}
      <button class="link danger" on:click={() => dispatch("delete", c.comment_id)}>Delete</button>
    {/if}
  </div>

  {#if c.replies?.length}
    <div class="replies">
      {#each c.replies as r}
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

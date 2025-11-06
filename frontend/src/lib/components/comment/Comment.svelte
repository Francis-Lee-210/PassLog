<script>
  import { createEventDispatcher, onMount } from "svelte";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  import urls from "$lib/js/api-urls.js";
  import { makeClient } from "$lib/js/http.js";
  import ReplyItem from "$lib/components/comment/ReplyItem.svelte";

  export let c, user, art; // c means comment

  const dispatch = createEventDispatcher();
  const http = makeClient();

  let working = false;
  let error = "";

  // Local state like LikeButton
  let liked = false;
  let likeCount = 0;
  let likeButtonClass = "action_btn like_btn";

  // Initialize state on mount
  onMount(() => {
    liked = !!c.liked_by_current_user;
    likeCount = c.like_count ?? 0;
  });

  // Sync local state with prop - runs whenever c changes
  $: {
    if (c) {
      liked = !!c.liked_by_current_user;
      likeCount = c.like_count ?? 0;
    }
  }

  // Reactive class computation to ensure Svelte re-evaluates on every change
  $: likeButtonClass = `action_btn like_btn ${liked ? 'liked' : ''}`;

  async function toggleLike() {
    working = true;
    try {
      const endpoint = urls.comments.like(c.comment_id);
      const data = await http.post(endpoint, {});

      // Update local state
      liked = data.liked;
      likeCount = data.like_count;

      // Update the prop for parent component
      c.liked_by_current_user = data.liked;
      c.like_count = data.like_count;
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

  // 扁平化replies，保持插入顺序，并添加深度信息
  function flattenReplies(replies, parentUsername = null, depth = 1, result = []) {
    if (!replies || !replies.length) return result;

    for (const reply of replies) {
      // 添加当前回复到结果数组，包含深度和父用户名信息
      result.push({
        ...reply,
        replied_to_username: parentUsername,
        depth: depth
      });

      // 递归处理子回复，深度+1
      if (reply.children?.length || reply.replies?.length) {
        flattenReplies(
          reply.children || reply.replies,
          reply.username,
          depth + 1,
          result
        );
      }
    }

    return result;
  }

  // 获取扁平化的回复列表，传入父评论的用户名
  $: flatReplies = flattenReplies(c.children || c.replies || [], c.username);

  // 点赞回复评论（支持扁平化结构）
  async function toggleReplyLike(commentId) {
    working = true;
    try {
      // Use POST endpoint for toggle (following article like pattern)
      const endpoint = urls.comments.like(commentId);
      const data = await http.post(endpoint, {});

      // Update the reply's state in the nested structure
      function updateReplyInTree(replies) {
        for (const reply of replies) {
          if (reply.comment_id === commentId) {
            reply.liked_by_current_user = data.liked;
            reply.like_count = data.like_count;
            return true;
          }
          if (reply.children?.length || reply.replies?.length) {
            if (updateReplyInTree(reply.children || reply.replies)) {
              return true;
            }
          }
        }
        return false;
      }

      updateReplyInTree(c.children || c.replies || []);

      // Force deep reactivity by reassigning the parent comment object
      c = { ...c };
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
</script>

<div class="comment">
  <div class="header">
    <a href={`/profile?userId=${c.user_id}`} class="user-link">
      <img src={avatarUrl(c.profile_pic_url)} alt={c.username} class="avatar" />
    </a>
    <div>
      <a href={`/profile?userId=${c.user_id}`} class="user-link">
        <strong>{c.username}</strong>
      </a>
      <span class="time">{new Date(c.created_at).toLocaleString()}</span>
    </div>
  </div>

  <div class="body">{@html c.content}</div>

  <div class="actions">
    <button
      class={likeButtonClass}
      on:click={toggleLike}
      disabled={working}
    >
      <svg class="btn_icon" viewBox="0 0 24 24">
        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
      </svg>
      <span class="btn_count">{likeCount}</span>
    </button>
    <button class="action_btn reply_btn" on:click={() => dispatch("reply", c.comment_id)}>
      <svg class="btn_icon" viewBox="0 0 24 24">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
      </svg>
      <span class="btn_text">Reply</span>
    </button>
    {#if canDelete}
      <button class="action_btn delete_btn" on:click={() => dispatch("delete", c.comment_id)}>
        <svg class="btn_icon" viewBox="0 0 24 24">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          <line x1="10" y1="11" x2="10" y2="17"></line>
          <line x1="14" y1="11" x2="14" y2="17"></line>
        </svg>
        <span class="btn_text">Delete</span>
      </button>
    {/if}
  </div>

  {#if flatReplies.length > 0}
    <div class="replies">
      {#each flatReplies as r}
        <ReplyItem
          reply={{
            id: r.comment_id,
            user_id: r.user_id,
            username: r.username,
            profile_pic_url: r.profile_pic_url,
            avatarUrl: r.avatar_url,
            avatar: r.username?.substring(0, 2).toUpperCase() || 'AN',
            content: r.content,
            timestamp: new Date(r.created_at).toLocaleString(),
            likes: r.like_count ?? 0,
            liked_by_current_user: r.liked_by_current_user,
            replied_to_username: r.replied_to_username,
            depth: r.depth
          }}
          onLike={() => toggleReplyLike(r.comment_id)}
          onReply={() => dispatch("reply", r.comment_id)}
          onDelete={user && (user.id === r.user_id || user.id === art.user_id) ? () => dispatch("delete", r.comment_id) : null}
        />
      {/each}
    </div>
  {/if}
</div>

<style>
  .comment {
    margin: 1.5rem 0;
    padding: 1rem;
    background-color: var(--paper-white, #fefefe);
    border: 3px solid var(--ink-black, #000);
    border-radius: 0.5rem;
    box-shadow: 0.3rem 0.3rem 0 var(--ink-black, #000);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .comment:hover {
    transform: translateY(-0.1rem);
    box-shadow: 0.4rem 0.4rem 0 var(--ink-black, #000);
  }

  .user-link {
    color: inherit;
    text-decoration: none;
    transition: color 0.2s ease;
  }

  .user-link:hover {
    color: var(--accent-blue, #3b82f6);
  }

  .user-link:hover strong {
    text-decoration: underline;
  }

  .header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
  }

  .avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--ink-black, #000);
    box-shadow: 0.2rem 0.2rem 0 var(--ink-black, #000);
  }

  .time {
    color: #666;
    font-size: 0.85rem;
    margin-left: 0.5rem;
    font-weight: 500;
  }

  .body {
    margin: 0.75rem 0;
    padding: 0.75rem;
    background-color: #f8f9fa;
    border-radius: 0.4rem;
    line-height: 1.6;
    border-left: 4px solid var(--accent-blue, #3b82f6);
  }

  .actions {
    display: flex;
    gap: 0.75rem;
    margin-top: 1rem;
    flex-wrap: wrap;
  }

  /* Neobrutalism Button Styles */
  .action_btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.5rem 1rem;
    border: 2px solid var(--ink-black, #000);
    border-radius: 0.4rem;
    background-color: var(--paper-white, #fff);
    cursor: pointer;
    font-weight: 600;
    font-size: 0.9rem;
    transition: all 0.1s ease;
    box-shadow: 0.15rem 0.15rem 0 var(--ink-black, #000);
    font-family: inherit;
  }

  .action_btn:hover {
    transform: translate(-0.1rem, -0.1rem);
    box-shadow: 0.25rem 0.25rem 0 var(--ink-black, #000);
  }

  .action_btn:active {
    transform: translate(0.15rem, 0.15rem);
    box-shadow: none;
  }

  .action_btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .btn_icon {
    width: 1rem;
    height: 1rem;
    stroke-width: 2.5;
    stroke: currentColor;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .btn_text {
    font-size: 0.9rem;
    font-weight: 600;
  }

  .btn_count {
    font-size: 0.9rem;
    font-weight: 700;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  /* Like Button */
  .like_btn {
    background-color: var(--paper-white, #fff);
    color: var(--ink-black, #000);
  }

  .like_btn:hover {
    background-color: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
  }

  .like_btn:hover .btn_icon {
    fill: var(--paper-white, #fff);
    stroke: var(--paper-white, #fff);
  }

  /* Liked state - must come after hover for proper specificity */
  .like_btn.liked {
    background-color: var(--accent-red, #ef4444) !important;
    color: var(--paper-white, #fff) !important;
  }

  .like_btn.liked .btn_icon {
    fill: var(--paper-white, #fff) !important;
    stroke: var(--paper-white, #fff) !important;
  }

  /* Reply Button */
  .reply_btn {
    background-color: var(--accent-blue, #3b82f6);
    color: var(--paper-white, #fff);
  }

  .reply_btn:hover {
    background-color: #2563eb;
  }

  /* Delete Button */
  .delete_btn {
    background-color: var(--paper-white, #fff);
    color: var(--accent-red, #ef4444);
    border-color: var(--accent-red, #ef4444);
  }

  .delete_btn:hover {
    background-color: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
  }

  .delete_btn:hover .btn_icon {
    stroke: var(--paper-white, #fff);
  }

  /* Replies Section - 简洁样式容器 */
  .replies {
    margin-top: 1rem;
    padding-top: 0.5rem;
  }

  /* Responsive Design */
  @media (max-width: 768px) {
    .comment {
      padding: 0.75rem;
      margin: 1rem 0;
    }

    .avatar {
      width: 36px;
      height: 36px;
    }

    .action_btn {
      padding: 0.4rem 0.8rem;
      font-size: 0.85rem;
    }

    .btn_icon {
      width: 0.9rem;
      height: 0.9rem;
    }

    .replies {
      margin-left: 1rem;
    }
  }
</style>

<script>
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import { createEventDispatcher } from "svelte";

  export let comment;
  export let articleId;

  const dispatch = createEventDispatcher();

  let showReply = false;
  let replyText = "";
  let showChildren = true;
  let working = false;
  let error = "";

  function getToken() {
    try {
      return localStorage.getItem("token") || "";
    } catch {
      return "";
    }
  }

  async function toggleLike() {
    error = "";
    const token = getToken();
    if (!token) {
      error = "Please sign in first";
      return;
    }
    working = true;
    try {
      // 根据是否已点赞选择 HTTP 方法
      const liked = !!comment.liked_by_current_user;
      const method = liked ? "DELETE" : "POST";
      const res = await fetch(`${PUBLIC_API_BASE_URL}/comments/${comment.comment_id}/like`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include"
      });
      if (!res.ok) throw new Error(`Operation failed: ${res.status}`);

       // 乐观更新本地 UI
      comment.liked_by_current_user = !liked;
      const next = (comment.like_count ?? 0) + (liked ? -1 : 1);
      comment.like_count = next < 0 ? 0 : next;

      // 通知父组件刷新（重新拉取评论数据，确保最终状态与后端一致）
      dispatch("refresh");
    } catch (e) {
      error = e?.message || "Unknown error";
    } finally {
      working = false;
    }
  }

  async function deleteComment() {
    error = "";
    const token = getToken();
    if (!token) {
      error = "Please sign in first";
      return;
    }
    if (!confirm("Are you sure you want to delete this comment?")) return;
    working = true;
    try {
      const res = await fetch(`${PUBLIC_API_BASE_URL}/comments/${comment.comment_id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include"
      });
      if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
      dispatch("refresh");
    } catch (e) {
      error = e?.message || "Unknown error";
    } finally {
      working = false;
    }
  }

  async function sendReply() {
    error = "";
    const token = getToken();
    if (!token) {
      error = "Please sign in first";
      return;
    }
    if (!replyText.trim()) {
      error = "Content cannot be empty";
      return;
    }
    working = true;
    try {
      const res = await fetch(`${PUBLIC_API_BASE_URL}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        credentials: "include",
        body: JSON.stringify({
          article_id: articleId,
          content: replyText.trim(),
          parent_id: comment.comment_id
        })
      });
      if (!res.ok) {
        let body = {};
        try { body = await res.json(); } catch {}
        throw new Error(body?.message || `Reply failed: ${res.status}`);
      }
      replyText = "";
      showReply = false;
      dispatch("refresh");
    } catch (e) {
      error = e?.message || "Unknown error";
    } finally {
      working = false;
    }
  }
</script>

<div class="ml-4 border-l pl-3 mt-2">
  <div class="flex items-center gap-2">
    <img src={comment.user?.profile_pic_url} class="w-6 h-6 rounded-full" alt="avatar" />
    <b>{comment.user?.username || "Anonymous"}</b>
    <small class="text-gray-400">{new Date(comment.created_at).toLocaleString()}</small>
  </div>

  <p>{comment.content}</p>

  <div class="flex gap-3 text-sm text-blue-600">
    <button on:click={toggleLike} disabled={working}>
      👍 {comment.like_count}
    </button>
    <button on:click={deleteComment} disabled={working}>🗑️ Delete</button>
    <button on:click={() => (showReply = !showReply)} disabled={working}>
      💬 Reply
    </button>
    <button on:click={() => (showChildren = !showChildren)} disabled={working}>
      {showChildren ? "Hide replies" : "Show replies"}
    </button>
  </div>

  {#if error}
    <p class="text-red-600 mt-1">{error}</p>
  {/if}

  {#if showReply}
    <div class="ml-6 mt-2">
      <textarea bind:value={replyText} placeholder="Write your reply..." class="border w-full p-1" rows="2" />
      <button on:click={sendReply} class="mt-1 px-2 py-1 bg-blue-500 text-white rounded" disabled={working}>
        Send
      </button>
    </div>
  {/if}

  {#if showChildren && comment.children && comment.children.length > 0}
    <div class="ml-4">
      {#each comment.children as child (child.id)}
        <svelte:self comment={child} {articleId} on:refresh={() => dispatch("refresh")} />
      {/each}
    </div>
  {/if}
</div>
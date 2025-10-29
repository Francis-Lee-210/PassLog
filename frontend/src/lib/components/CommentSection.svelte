<script>
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import { createEventDispatcher } from "svelte";
  import CommentItem from "./CommentItem.svelte";

  export let articleId;
  export let comments = [];

  const dispatch = createEventDispatcher();

  let newComment = "";
  let submitting = false;
  let error = "";

  function getToken() {
    try {
      return localStorage.getItem("token") || "";
    } catch {
      return "";
    }
  }

  async function postTopLevelComment() {
    error = "";
    if (!newComment.trim()) {
      error = "Content cannot be empty";
      return;
    }
    const token = getToken();
    if (!token) {
      error = "Please sign in first";
      return;
    }
    submitting = true;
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
          content: newComment.trim(),
          parent_id: null
        })
      });
      if (!res.ok) {
        let body = {};
        try { body = await res.json(); } catch {}
        throw new Error(body?.message || `Create failed: ${res.status}`);
      }
      newComment = "";
      dispatch("refresh");
    } catch (e) {
      error = e?.message || "Unknown error";
    } finally {
      submitting = false;
    }
  }
</script>


<section class="mt-2">
  <h2 class="text-lg font-semibold mb-2">Comments</h2>

  <textarea
    bind:value={newComment}
    placeholder="Write your comment..."
    class="border w-full p-2 mb-2"
    rows="3"
  ></textarea>
  <button on:click={postTopLevelComment} class="bg-blue-600 text-white px-3 py-1 rounded" disabled={submitting}>
    {submitting ? "Submitting..." : "Post comment"}
  </button>
  {#if error}
    <p class="text-red-600 mt-1">{error}</p>
  {/if}

  <div class="mt-4">
    {#if !Array.isArray(comments) || comments.length === 0}
      <p class="text-gray-500">No comments yet</p>
    {:else}
      {#each comments as comment (comment.comment_id)}
        <CommentItem {comment} {articleId} on:refresh={() => dispatch("refresh")} />
      {/each}
    {/if}
  </div>
</section>

<style>
  /* 可根据项目的样式体系替换 */
</style>
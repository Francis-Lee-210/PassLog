<script>
  import { createEventDispatcher } from "svelte";
  export let c, user, art;
  const dispatch = createEventDispatcher();
  $: canDelete = user && (user.id === c.user_id || user.id === art.user_id);
</script>

<div class="comment">
  <div class="header">
    <img src={c.avatar || "/default-avatar.png"} alt="" class="avatar" />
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

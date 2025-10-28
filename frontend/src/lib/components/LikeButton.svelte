<script>
  import { onMount } from "svelte";
  export let articleId; // 外部传入文章id

  let liked = false;
  let likes = 0;

  async function load() {
    const res = await fetch(`/api/articles/${articleId}/like`, {
      headers: { Authorization: "Bearer " + localStorage.getItem("jwt") }
    });
    const data = await res.json();
    liked = data.liked;
    likes = data.likes;
  }

  async function toggle() {
    const res = await fetch(`/api/articles/${articleId}/like`, {
      method: "POST",
      headers: { Authorization: "Bearer " + localStorage.getItem("jwt") }
    });
    const data = await res.json();
    liked = data.liked;
    likes += liked ? 1 : -1;
  }

  onMount(load);
</script>

<button on:click={toggle} class:liked>
  {liked ? "❤️" : "🤍"}
  {likes}
</button>

<style>
  button {
    border: 1px solid #ccc;
    background: #fff;
    padding: 0.3rem 0.6rem;
    border-radius: 4px;
    cursor: pointer;
  }
  button.liked {
    background: #ffe8e8;
    border-color: #ff6b6b;
  }
</style>

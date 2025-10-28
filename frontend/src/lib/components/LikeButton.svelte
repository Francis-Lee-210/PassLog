<script>
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  export let articleId; // 外部传入文章id

  const http = makeClient();

  let liked = false;
  let likes = 0;
  let busy = false;

  async function load() {
    try {
      const data = await http.get(urls.likes.status(articleId));
      liked = data.liked;
      likes = data.likes;
    } catch (e) {
      // 未登录或接口错误，降级仅显示点赞数（从文章详情读取）
      try {
        const art = await http.get(urls.articles.detail(articleId));
        likes = art.likes || 0;
        liked = false;
      } catch {
        // 保持默认
      }
    }
  }

  async function toggle() {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("请先登录后再点赞");
      window.location.href = "/login";
      return;
    }
    if (busy) return;
    busy = true;
    try {
      const data = await http.post(urls.likes.like(articleId), {});
      liked = data.liked;
      likes += liked ? 1 : -1;
    } catch (e) {
      alert(e.message || "点赞失败");
    } finally {
      busy = false;
    }
  }

  onMount(load);
</script>

<button on:click={toggle} class:liked disabled={busy}>
  {liked ? "❤️" : "🤍"} {likes}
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

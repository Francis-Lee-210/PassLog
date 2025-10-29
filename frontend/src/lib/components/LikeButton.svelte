<script>
  import { onMount } from 'svelte';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';
  import urls from '../js/api-urls';
  import { makeClient } from '$lib/js/http';
  const http = makeClient();
  
  export let articleId; // 外部传入文章id
  let liked = false;
  let likes = 0;
  let busy = false;

  async function load() {
    try {
      const data = await http.get(urls.likes.status(articleId));
      liked = data.liked;
      likes = data.likes;
    } catch (e) {
      // 降级方案：接口不可用时尝试读文章详情拿点赞数
      try {
        const art = await http.get(urls.articles.detail(articleId));
        likes = art.likes || 0;
        liked = false;
      } catch {
        // 保持默认值（0/false）
      }
    }
  }

  // 点赞/取消点赞：
  // 1) 要求已登录（有 token），否则提示并跳转登录
  // 2) busy 防重复提交
  // 3) 成功后根据返回 liked 增减计数（本地即时更新）
  async function toggle() {
    const token = localStorage.getItem("jwt"); // 使用原始代码中的jwt键名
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

  // 组件挂载后加载点赞状态
  onMount(load);
</script>

<!-- 点赞按钮：显示当前点赞数；根据 liked 展示心形样式；busy 时禁用 -->
<button on:click={toggle} class:liked disabled={busy}>
  {liked ? "❤️" : "🤍"}
  {likes}
</button>

<style>
  /* 按钮基础样式 */
  button {
    border: 1px solid #ccc;
    background: #fff;
    padding: 0.3rem 0.6rem; /* 保留原始的rem单位 */
    border-radius: 4px;
    cursor: pointer;
  }
  /* 已点赞态样式（浅红背景与边框） */
  button.liked {
    background: #ffe8e8;
    border-color: #ff6b6b;
  }
</style>

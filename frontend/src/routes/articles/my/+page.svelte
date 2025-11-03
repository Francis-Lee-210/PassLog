<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import LoginPrompt from "$lib/components/LoginPrompt.svelte";
  import ArticleCard from "$lib/components/ArticleCard.svelte";

  const http = makeClient();

  let articles = [];
  let loading = true;
  let search = "";
  let sortBy = "date";
  let user = null;
  let error = null;

  function getCurrentUser() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload; // { id, username, isAdmin }
    } catch {
      return null;
    }
  }

  async function loadMyArticles() {
    loading = true;
    error = null;
    try {
      // 首先检查用户是否登录
      user = getCurrentUser();
      if (!user) {
        error = "请先登录查看您的文章";
        articles = [];
        return;
      }

      // 构建请求URL，添加my=true参数确保只获取当前用户的文章
      const listUrl = urls.articles.list({ q: search, sortBy, my: true });
      const data = await http.get(listUrl);
      let items = Array.isArray(data) ? data : [];

      // 前端二次过滤，确保只显示当前用户的文章
      const uid = user.id;
      const uname = user.username;
      items = items.filter((a) => (uid ? a.user_id === uid : (uname ? a.username === uname : false)));

      articles = items;
    } catch (err) {
      console.error("Load my articles failed:", err);
      error = "加载文章失败，请稍后重试";
      articles = [];
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadMyArticles();
  });

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  function handleSearch() {
    loadMyArticles();
  }

  function handleSort() {
    loadMyArticles();
  }

  function plainExcerpt(html = "", max = 200) {
    try {
      const text = String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      return text.length > max ? text.slice(0, max) + "..." : text;
    } catch {
      return "";
    }
  }


</script>

<svelte:head><title>我的文章 - My Articles</title></svelte:head>

<h1>我的文章</h1>

<div class="controls">
  <input type="text" bind:value={search} placeholder="搜索您的文章..." />
  <button on:click={handleSearch}>搜索</button>

  <select bind:value={sortBy} on:change={handleSort}>
    <option value="date">按日期排序</option>
    <option value="title">按标题排序</option>
    <option value="likes">按点赞数量排序</option>
  </select>

  <button on:click={() => goto("/articles/new")}>写新文章</button>
</div>

{#if loading}
  <p>加载文章中...</p>
{:else if error}
  {#if !user}
    <LoginPrompt message={error} />
  {:else}
    <div class="error">
      <p>{error}</p>
    </div>
  {/if}
{:else if articles.length === 0}
  <p>您还没有发表任何文章。<a href="/articles/new">写一篇新文章</a>吧！</p>
{:else}
  <div class="article-list">
    {#each articles as art}
      <ArticleCard article={{ 
        id: art.article_id, 
        title: art.title, 
        content: art.content, 
        created_at: art.created_at,
        likes_count: art.likes_count || art.likes || 0,
        comments_count: art.comments_count || art.comments || 0,
        favorites_count: art.favorites_count || art.favorites || 0,
        username: art.username,
        user_id: art.user_id,
        avatar_url: art.avatar_url
      }} />
    {/each}
  </div>
{/if}

<style>
  .controls {
    margin-bottom: 2rem;
    display: flex;
    gap: 1rem;
    align-items: center;
    flex-wrap: wrap;
  }

  /* 与其他页面相同的文章列表容器样式 */
  .article-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  /* 样式已由ArticleCard组件处理 */
  .error {
    background-color: #fee;
    border: 1px solid #fcc;
    padding: 1rem;
    border-radius: 4px;
  }
</style>
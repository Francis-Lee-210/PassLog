<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public"; // 新增：环境变量API基地址
  import LoginPrompt from "$lib/components/LoginPrompt.svelte";
  import ArticleCard from "$lib/components/ArticleCard.svelte";

  const http = makeClient();

  let articles = [];
  let loading = true;
  let search = "";
  let sortBy = "date";
  let myOnly = false;  // 新增：只看我的开关
  let user = null;     // 新增：当前用户信息
  let showLoginPrompt = false; // 控制登录提示组件显示

  // 新增：解析本地token得到当前用户（用于前端本地过滤）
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

  async function loadArticles() {
    loading = true;
    try {
      const listUrl = urls.articles.list({ q: search, sortBy, my: myOnly }); // 保留传参my
      const data = await http.get(listUrl);
      let items = Array.isArray(data) ? data : [];

      // 新增：列表摘要显示（去HTML标签避免<img=,src=>等残缺标签）
      const stripTags = (html = "") =>
        String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

      // 新增：前端本地过滤"只看我的"（后端不改也能用）
      if (myOnly) {
        if (!user) {
          showLoginPrompt = true;
          myOnly = false;
        } else {
          const uid = user.id;
          const uname = user.username;
          items = items.filter((a) => (uid ? a.user_id === uid : (uname ? a.username === uname : false)));
        }
      }

      // 可用于渲染时：plainExcerpt = stripTags(art.content).slice(0,200)+'...'
      articles = items;
    } catch (err) {
      console.error("Load articles failed:", err);
      articles = [];
    } finally {
      loading = false; // 新增：确保loading复位
    }
  }

  onMount(() => {
    user = getCurrentUser(); // 新增：加载时解析用户
    loadArticles();
  });

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  function handleSearch() {
    loadArticles();
  }

  function handleSort() {
    loadArticles();
  }

  // 新增：从HTML提取纯文本摘要，避免显示残缺标签
  function plainExcerpt(html = "", max = 200) {
    try {
      // 去掉所有HTML标签
      const text = String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      return text.length > max ? text.slice(0, max) + "..." : text;
    } catch {
      return "";
    }
  }
</script>

<svelte:head><title>Articles</title></svelte:head>

<h1>All Articles</h1>

<div class="controls">
  <input type="text" bind:value={search} placeholder="Search articles..." />
  <button on:click={handleSearch}>Search</button>

  <select bind:value={sortBy} on:change={handleSort}>
    <option value="date">Sort by Date</option>
    <option value="title">Sort by Title</option>
    <option value="username">Sort by Author</option>
    <option value="likes">Sort by Likes</option>
  </select>

  <!-- 新增：只看我的复选框 -->
  <label style="display:flex;align-items:center;gap:6px;">
    <input type="checkbox" bind:checked={myOnly} on:change={loadArticles} />
    只看我的
  </label>

  <button on:click={() => goto("/articles/new")}>New Article</button>
</div>

{#if loading}
  <p>Loading articles...</p>
{:else if articles.length === 0}
  <p>No articles found.</p>
{:else}
  <div class="article-list">
    {#each articles as art}
      <!-- 使用与用户资料页面相同的结构和容器 -->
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

<!-- 登录提示组件：当需要登录时显示 -->
{#if showLoginPrompt}
  <LoginPrompt message="请先登录后再使用'只看我的'筛选" />
{/if}

<style>
  .controls {
    margin-bottom: 2rem;
    display: flex;
    gap: 1rem;
    align-items: center;
  }

  /* 与用户资料页面相同的文章列表容器样式 */
  .article-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  /* 样式已由ArticleCard组件处理 */
</style>

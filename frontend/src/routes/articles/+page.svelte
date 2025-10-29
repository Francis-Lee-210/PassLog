<script>
  import { onMount } from "svelte";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import { goto } from "$app/navigation";
  import urls from "$lib/js/api-urls";
  import { makeClient } from "$lib/js/http";
  const API = PUBLIC_API_BASE_URL || "http://localhost:3000/api";
  const http = makeClient();
  
  // 简单的用户登录检查和获取用户信息
  function getCurrentUser() {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        // 简单模拟用户对象（实际应该解析JWT token）
        return { username: 'currentUser' }; // 占位符
      }
      return null;
    } catch {
      return null;
    }
  }

  let articles = [];
  let loading = false;
  let error = '';
  let searchQuery = '';
  let sortBy = "date";
  let myOnly = false;
  let user;

  onMount(() => {
    user = getCurrentUser(); // 新增：加载时解析用户
    loadArticles();
  });

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  async function loadArticles() {
    loading = true;
    error = '';
    try {
      // 构建查询参数
      const params = new URLSearchParams();
      if (searchQuery) params.append('q', searchQuery);
      params.append('sortBy', sortBy);
      params.append('my', myOnly.toString());
      
      const res = await http.get(`${API}/articles?${params}`);
      // 处理API响应格式，提取文章数据
      articles = res.articles || [];
    } catch (err) {
      error = err.message || 'Failed to load articles';
    } finally {
      loading = false;
    }
  }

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
  <input type="text" bind:value={searchQuery} placeholder="Search articles..." />
  <button on:click={handleSearch}>Search</button>

  <select bind:value={sortBy} on:change={handleSort}>
      <option value="date">Sort by Date</option>
      <option value="username">Sort by Author</option>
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
  {#each articles as art}
    <article>
      <h2><a href="/articles/{art.article_id}">{art.title}</a></h2>
      <p><small>By {art.username} · {new Date(art.created_at).toLocaleString()}</small></p>
      {#if art.header_image}
          <img src="{BASE}{art.header_image}" alt="" style="max-width: 200px;" />
        {/if}
        <!-- 改为纯文本摘要，避免残缺的<img>标签出现在列表 -->
        <p>{plainExcerpt(art.content, 200)}</p>
        <p>❤️ {art.likes} likes</p>
    </article>
  {/each}
{/if}

<style>
  .controls {
    margin-bottom: 2rem;
    display: flex;
    gap: 1rem;
    align-items: center;
  }

  article {
    margin-bottom: 2rem;
    border-bottom: 1px solid #ddd;
    padding-bottom: 1rem;
  }

  a {
    text-decoration: none;
    color: #0066cc;
  }
</style>

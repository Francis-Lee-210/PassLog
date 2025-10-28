<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public"; // 新增导入

  const http = makeClient();

  let articles = [];
  let loading = true;
  let search = "";
  let sortBy = "date";
  let myOnly = false;

  async function loadArticles() {
    loading = true;
    try {
      const listUrl = urls.articles.list({ q: search, sortBy, my: myOnly });
      const data = await http.get(listUrl);
      articles = Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Load articles failed:", err);
      articles = [];
    } finally {
      loading = false;
    }
  }

  onMount(loadArticles);

  function handleSearch() {
    loadArticles();
  }

  function handleSort() {
    loadArticles();
  }

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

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
  </select>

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

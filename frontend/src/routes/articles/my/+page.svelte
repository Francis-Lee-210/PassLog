<script>
  import "$lib/css/app.css";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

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
      user = getCurrentUser();
      if (!user) {
        error = "请先登录查看您的文章";
        articles = [];
        return;
      }

      const listUrl = urls.articles.list({ q: search, sortBy, my: true });
      const data = await http.get(listUrl);
      let items = Array.isArray(data) ? data : [];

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

  function handleLogin() {
    goto("/");
  }
</script>

<svelte:head><title>我的文章 - My Articles</title></svelte:head>

<div class="wrapper">
  <div class="my_articles_container">
    <!-- Header Section -->
    <header class="article_header">
      <div class="header_content">
        <div class="article_meta">
          <span class="publish_date">个人空间</span>
          <span class="read_time">我的文章列表</span>
        </div>
        <h1 class="article_title">我的文章</h1>
      </div>
    </header>

    <!-- Controls Section -->
    <section class="controls_section">
      <div class="controls_card">
        <div class="controls">
          <input class="control_input" type="text" bind:value={search} placeholder="搜索您的文章..." />
          <button class="primary_button" on:click={handleSearch}>搜索</button>

          <select class="control_select" bind:value={sortBy} on:change={handleSort}>
            <option value="date">按日期排序</option>
            <option value="title">按标题排序</option>
            <option value="likes">按点赞数量排序</option>
          </select>

          <button class="accent_button" on:click={() => goto("/articles/new")}>写新文章</button>
        </div>
      </div>
    </section>

    <!-- Content Section -->
    {#if loading}
      <section class="list_section">
        <div class="info_card">
          <p>加载文章中...</p>
        </div>
      </section>
    {:else if error}
      <section class="list_section">
        <div class="error_card">
          <p>{error}</p>
          {#if !user}
            <button class="primary_button" on:click={handleLogin}>去登录</button>
          {/if}
        </div>
      </section>
    {:else if articles.length === 0}
      <section class="list_section">
        <div class="info_card">
          <p>您还没有发表任何文章。<a class="link" href="/articles/new">写一篇新文章</a>吧！</p>
        </div>
      </section>
    {:else}
      <section class="list_section">
        {#each articles as art}
          <article class="article_item_card">
            <h2 class="item_title"><a class="link" href="/articles/{art.article_id}">{art.title}</a></h2>
            <p class="item_meta"><small>发布于 {new Date(art.created_at).toLocaleString()}</small></p>
            {#if art.header_image}
              <div class="item_image_wrap">
                <img class="item_image" src="{BASE}{art.header_image}" alt="" />
              </div>
            {/if}
            <p class="item_excerpt">{plainExcerpt(art.content, 200)}</p>
            <p class="item_likes">❤️ {art.likes} 点赞</p>
          </article>
        {/each}
      </section>
    {/if}
  </div>
  
</div>

<style>
  :global(body){
    margin: 0;
    padding: 0;
  }

  .wrapper {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
    overflow-y: auto;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: calc(80px + 2em) 1em 2em 1em;
    box-sizing: border-box;
  }

  .my_articles_container {
    max-width: 900px;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2em;
  }

  /* Header Section */
  .article_header {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 2em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
    animation: slideInFromTop 0.6s ease-out;
  }

  .article_meta {
    display: flex;
    gap: 1em;
    margin-bottom: 1em;
    font-size: 0.9em;
    color: var(--ink-black);
    opacity: 0.7;
  }

  .article_title {
    font-size: 2.2em;
    font-weight: 700;
    color: var(--ink-black);
    margin-bottom: 0.5em;
    line-height: 1.2;
    font-family: var(--font-heading);
  }

  /* Controls Section */
  .controls_section { animation: slideInFromLeft 0.6s ease-out 0.2s both; }

  .controls_card {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 1.5em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
  }

  .controls {
    display: flex;
    gap: 1rem;
    align-items: center;
    flex-wrap: wrap;
  }

  .control_input,
  .control_select {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 0.6em 0.8em;
    font-size: 1em;
    color: var(--ink-black);
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
  }

  .primary_button {
    background-color: var(--accent-blue);
    border: var(--border-stroke) solid var(--ink-black);
    padding: 0.6em 1.2em;
    cursor: pointer;
    border-radius: 0.5em;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
    transition: transform 0.1s ease, box-shadow 0.1s ease, background-color 0.2s ease;
    color: var(--paper-white);
    font-weight: 600;
  }
  .primary_button:hover { background-color: var(--accent-red); }
  .primary_button:active { transform: translate(0.2em, 0.2em); box-shadow: none; }

  .accent_button {
    background-color: var(--primary-yellow);
    border: var(--border-stroke) solid var(--ink-black);
    padding: 0.6em 1.2em;
    cursor: pointer;
    border-radius: 0.5em;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
    transition: transform 0.1s ease, box-shadow 0.1s ease, background-color 0.2s ease;
    color: var(--ink-black);
    font-weight: 600;
  }
  .accent_button:hover { background-color: var(--accent-red); color: var(--paper-white); }
  .accent_button:active { transform: translate(0.2em, 0.2em); box-shadow: none; }

  /* List Section */
  .list_section { animation: slideInFromBottom 0.6s ease-out 0.4s both; }

  .article_item_card {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 1.5em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
    margin-bottom: 1.5em;
  }

  .item_title { font-size: 1.4em; margin: 0 0 0.6em 0; font-family: var(--font-heading); }
  .item_meta { margin: 0 0 0.8em 0; opacity: 0.8; }

  .item_image_wrap {
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    overflow: hidden;
    width: 100%;
    max-width: 400px;
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
    margin: 0.5em 0 1em 0;
  }
  .item_image { width: 100%; height: auto; display: block; }

  .item_excerpt { line-height: 1.6; margin-bottom: 0.6em; }
  .item_likes { font-weight: 600; }

  .link {
    text-decoration: none;
    color: var(--accent-blue);
  }
  .link:hover { text-decoration: underline; }

  .error_card, .info_card {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 1.2em 1.5em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
  }

  .error_card { border-color: var(--ink-black); }

  /* Animations */
  @keyframes slideInFromTop {
    from { opacity: 0; transform: translateY(-2em); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes slideInFromLeft {
    from { opacity: 0; transform: translateX(-2em); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes slideInFromBottom {
    from { opacity: 0; transform: translateY(2em); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>
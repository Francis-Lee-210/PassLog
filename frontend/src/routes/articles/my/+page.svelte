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
  let favoriteCounts = {}; // 收藏数量缓存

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

  // 加载单个文章的收藏数量
  async function loadFavoriteCount(articleId) {
    try {
      const res = await http.get(urls.favorites.count(articleId));
      return res.count || 0;
    } catch {
      return 0;
    }
  }

  // 批量加载文章的收藏数量
  async function loadAllFavoriteCounts(articles) {
    const counts = {};
    for (const art of articles) {
      const count = await loadFavoriteCount(art.article_id);
      counts[art.article_id] = count;
    }
    favoriteCounts = { ...favoriteCounts, ...counts };
  }

  async function loadMyArticles() {
    loading = true;
    error = null;
    try {
      user = getCurrentUser();
      if (!user) {
        error = "Please login to view your articles";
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

      // 加载收藏数量
      if (articles.length > 0) {
        await loadAllFavoriteCounts(articles);
      }
    } catch (err) {
      console.error("Load my articles failed:", err);
      error = "Failed to load articles, please try again later";
      articles = [];
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadMyArticles();
  });

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  // 处理图片路径：拼接BASE URL
  function processImagePath(imagePath) {
    if (!imagePath) return "";
    if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
      return imagePath; // 绝对URL直接返回
    }
    return BASE + imagePath; // 相对路径拼接BASE URL
  }

  function handleSearch() {
    loadMyArticles();
  }

  function handleSort() {
    loadMyArticles();
  }

  function plainExcerpt(html = "", max = 200) {
    try {
      // Create a temporary div element to decode HTML entities
      const div = document.createElement('div');
      div.innerHTML = String(html);
      // Get text content which will have entities decoded and tags removed
      const text = (div.textContent || div.innerText || '')
        .replace(/\s+/g, ' ')
        .trim();
      return text.length > max ? text.slice(0, max) + '...' : text;
    } catch {
      return '';
    }
  }

  function handleLogin() {
    goto("/");
  }
</script>

<svelte:head><title>My Articles</title></svelte:head>

<div class="view_all_wrapper">
  <div class="view_all_header">
    <h1 class="page_title">My Articles</h1>
    <p class="page_subtitle">Manage and view all your published articles</p>
  </div>

  {#if loading}
    <div class="loading-container">
      <div class="loading-spinner"></div>
      <p>Loading articles...</p>
    </div>
  {:else if error}
    <div class="error-container">
      <p class="error-message">{error}</p>
      {#if !user}
        <button class="primary_button" on:click={handleLogin}>Go to Login</button>
      {/if}
    </div>
  {:else if articles.length === 0}
    <div class="empty-container">
      <p>You haven't published any articles yet. <a class="link" href="/articles/new">Write a new article</a>!</p>
    </div>
  {:else}
    <!-- Controls Section -->
    <section class="controls_section">
      <div class="controls_card">
        <div class="controls">
          <input class="control_input" type="text" bind:value={search} placeholder="Search articles..." />
          <button class="primary_button" on:click={handleSearch}>Search</button>

          <select class="control_select" bind:value={sortBy} on:change={handleSort}>
            <option value="date">Sort by Date</option>
            <option value="title">Sort by Title</option>
            <option value="likes">Sort by Likes</option>
          </select>

          <button class="accent_button" on:click={() => goto("/articles/new")}>Write New Article</button>
        </div>
      </div>
    </section>

    <div class="articles_list">
      {#each articles as art}
        <article class="article_item_card">
            <h2 class="item_title"><a class="link" href={`/ArticleDetails?id=${art.article_id}`} on:click|preventDefault={() => goto(`/ArticleDetails?id=${art.article_id}`)}>{art.title}</a></h2>
            <p class="item_meta"><small>Published on {new Date(art.created_at).toLocaleString()}</small></p>

            <!-- Image and Excerpt in same row -->
            <div class="article_content_row">
              {#if art.header_image}
                <div class="item_image_wrap">
                  <img class="item_image" src="{processImagePath(art.header_image)}" alt="" />
                </div>
              {/if}
              <p class="item_excerpt">{plainExcerpt(art.content, 380)}</p>
            </div>

            <!-- Stats Row: Like, Comment and Favorite -->
            <div class="stats_row">
              <div class="stat_item like_stat">
                <div class="stat_icon_wrapper">
                  <svg class="stat_icon" viewBox="0 0 24 24">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                  </svg>
                </div>
                <span class="stat_count">{art.likes || 0}</span>
              </div>

              <div class="stat_item comment_stat">
                <div class="stat_icon_wrapper">
                  <svg class="stat_icon" viewBox="0 0 24 24">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                </div>
                <span class="stat_count">{art.comments_count || 0}</span>
              </div>

              <div class="stat_item favorite_stat">
                <div class="stat_icon_wrapper">
                  <svg class="stat_icon" viewBox="0 0 24 24">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                  </svg>
                </div>
                <span class="stat_count">{favoriteCounts[art.article_id] || 0}</span>
              </div>
            </div>
          </article>
        {/each}
      </div>
    {/if}
</div>

<style>
  :global(body){
    margin: 0;
    padding: 0;
  }

  .view_all_wrapper {
    width: 100%;
    min-height: 100vh;
    background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    padding: 2em;
    box-sizing: border-box;
  }

  .view_all_header {
    text-align: center;
    margin-bottom: 3em;
  }

  .page_title {
    font-size: 3em;
    font-weight: bold;
    color: white;
    margin: 0 0 0.5em 0;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .page_subtitle {
    font-size: 1.2em;
    color: white;
    margin: 0;
    opacity: 0.8;
  }

  /* Controls Section */
  .controls_section {
    margin-bottom: 2em;
    animation: slideInFromLeft 0.6s ease-out 0.2s both;
  }

  .controls_card {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 1.5em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
    max-width: 1600px;
    margin: 0 auto;
    box-sizing: border-box;
  }

  .controls {
    display: flex;
    gap: 1rem;
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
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
    font-family: inherit;
  }

  .control_input {
    min-width: 250px;
    flex: 1;
  }

  .control_input:focus,
  .control_select:focus {
    outline: none;
    border-color: var(--accent-blue);
    box-shadow: 0.15em 0.15em 0 var(--accent-blue);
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
    font-family: inherit;
    font-size: 1em;
  }

  .primary_button:hover {
    background-color: var(--accent-red);
  }

  .primary_button:active {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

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
    font-family: inherit;
    font-size: 1em;
  }

  .accent_button:hover {
    background-color: var(--accent-red);
    color: var(--paper-white);
  }

  .accent_button:active {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  /* Articles List */
  .articles_list {
    max-width: 1600px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.5rem;
    box-sizing: border-box;
  }

  .article_item_card {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    padding: 2em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    box-sizing: border-box;
  }

  .article_item_card:hover {
    transform: translateY(-0.2em);
    box-shadow: 0.6em 0.6em 0 var(--ink-black);
  }

  .item_title {
    font-size: 1.8em;
    margin: 0 0 0.5em 0;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .item_meta {
    margin: 0 0 1em 0;
    opacity: 0.7;
    font-size: 0.9em;
  }

  /* Content Row: Image + Excerpt */
  .article_content_row {
    display: flex;
    gap: 1.5em;
    margin-bottom: 1em;
    align-items: flex-start;
  }

  .item_image_wrap {
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    overflow: hidden;
    width: 150px;
    height: 150px;
    flex-shrink: 0;
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .item_image_wrap:hover {
    transform: translateY(-0.2em);
    box-shadow: 0.4em 0.4em 0 var(--ink-black);
  }

  .item_image {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
  }

  .item_excerpt {
    line-height: 1.6;
    margin: 0;
    flex: 1;
    color: var(--ink-black);
    font-size: 1.2em;
    letter-spacing: 0.02em;
  }

  /* Stats Row: Like + Comment */
  .stats_row {
    display: flex;
    gap: 1.5em;
    align-items: center;
    margin-top: 1em;
    padding-top: 1em;
    border-top: 2px solid rgba(0, 0, 0, 0.1);
  }

  .stat_item {
    display: flex;
    align-items: center;
    gap: 0.5em;
  }

  .stat_icon_wrapper {
    background-color: var(--primary-yellow);
    border: var(--border-stroke) solid var(--ink-black);
    padding: 0.6em;
    border-radius: 0.5em;
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .like_stat .stat_icon_wrapper {
    background-color: var(--accent-red);
  }

  .comment_stat .stat_icon_wrapper {
    background-color: var(--accent-blue);
  }

  .favorite_stat .stat_icon_wrapper {
    background-color: var(--primary-yellow);
  }

  .stat_icon {
    width: 1.2em;
    height: 1.2em;
    stroke-width: 2.5;
    stroke: var(--paper-white);
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    display: block;
  }

  .like_stat .stat_icon {
    fill: var(--paper-white);
  }

  .favorite_stat .stat_icon {
    fill: white;
    stroke: white;
  }

  .stat_count {
    font-weight: 700;
    font-size: 1.1em;
    color: var(--ink-black);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .link {
    text-decoration: none;
    color: var(--accent-blue);
    font-weight: 600;
  }

  .link:hover {
    text-decoration: underline;
  }

  /* Loading, Error, Empty States */
  .loading-container,
  .error-container,
  .empty-container {
    max-width: 1600px;
    margin: 2em auto;
    padding: 3em 2em;
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black);
    text-align: center;
  }

  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
  }

  .loading-spinner {
    width: 50px;
    height: 50px;
    border: 4px solid var(--ink-black);
    border-top: 4px solid var(--primary-yellow);
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .loading-container p,
  .error-container p,
  .empty-container p {
    font-size: 1.2em;
    color: var(--ink-black);
    margin: 0;
  }

  .error-message {
    color: var(--accent-red);
    font-weight: 600;
  }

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

  /* Responsive Design */
  @media (max-width: 1024px) {
    .view_all_wrapper {
      padding: 1.5em;
    }

    .page_title {
      font-size: 2.5em;
    }

    .page_subtitle {
      font-size: 1.1em;
    }
  }

  @media (max-width: 768px) {
    .view_all_wrapper {
      padding: 1em;
    }

    .view_all_header {
      margin-bottom: 2em;
    }

    .page_title {
      font-size: 2em;
    }

    .page_subtitle {
      font-size: 1em;
    }

    .controls {
      flex-direction: column;
      gap: 0.8rem;
    }

    .control_input,
    .control_select,
    .primary_button,
    .accent_button {
      width: 100%;
    }

    .article_item_card {
      padding: 1.5em;
    }

    .item_title {
      font-size: 1.5em;
    }

    .article_content_row {
      flex-direction: column;
      gap: 1em;
    }

    .item_image_wrap {
      width: 100%;
      height: 200px;
    }

    .stats_row {
      gap: 1em;
    }
  }

  @media (max-width: 480px) {
    .page_title {
      font-size: 1.8em;
    }

    .page_subtitle {
      font-size: 0.95em;
    }

    .item_title {
      font-size: 1.3em;
    }

    .article_item_card {
      padding: 1.2em;
    }

    .item_image_wrap {
      height: 180px;
    }

    .stat_icon_wrapper {
      padding: 0.5em;
    }

    .stat_icon {
      width: 1em;
      height: 1em;
    }

    .stat_count {
      font-size: 1em;
    }

    .controls_card {
      padding: 1em;
    }
  }
</style>
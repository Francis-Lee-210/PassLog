<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import ArticleCard from "$lib/components/others/ArticleCard.svelte";

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  let items = [];
  let loading = true;
  let error = null;

  let search = "";
  let sortBy = "date";
  let currentPage = 1;
  const itemsPerPage = 18;
  let totalPages = 1;
  let allItems = [];
  let filteredItems = [];
  let likeStates = {}; // 跟踪点赞状态
  let favoriteStates = {}; // 跟踪收藏状态

  function getCurrentUser() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      return JSON.parse(atob(token.split(".")[1]));
    } catch {
      return null;
    }
  }

  let user = null;

  async function loadFavorites() {
    loading = true;
    error = null;
    try {
      user = getCurrentUser();
      if (!user) {
        error = "Please login to view your favorites";
        items = [];
        allItems = [];
        filteredItems = [];
        return;
      }
      const data = await http.get(urls.favorites.my({ sortBy }));
      allItems = Array.isArray(data) ? data : [];

      // Apply search filter
      applySearchFilter();
    } catch (e) {
      error = e.message || "Failed to load favorites";
      items = [];
      allItems = [];
      filteredItems = [];
    } finally {
      loading = false;
    }
  }

  function applySearchFilter() {
    if (!search.trim()) {
      filteredItems = [...allItems];
    } else {
      const searchLower = search.toLowerCase().trim();
      filteredItems = allItems.filter(item => {
        const titleMatch = item.title?.toLowerCase().includes(searchLower);
        const contentMatch = item.content?.toLowerCase().includes(searchLower);
        const usernameMatch = item.username?.toLowerCase().includes(searchLower);
        return titleMatch || contentMatch || usernameMatch;
      });
    }

    // Calculate total pages based on filtered items
    totalPages = Math.ceil(filteredItems.length / itemsPerPage);
    currentPage = 1;

    // Update displayed items
    updateDisplayedItems();
  }

  async function updateDisplayedItems() {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    items = filteredItems.slice(startIndex, endIndex);

    // 加载当前页文章的状态
    if (items.length > 0) {
      await loadAllLikeStates();
      await loadAllFavoriteStates();
    }
  }

  function handleSearch() {
    applySearchFilter();
  }

  function goToPage(page) {
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    updateDisplayedItems();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 加载单篇文章的点赞状态
  async function loadLikeStatus(articleId) {
    if (!user) {
      const article = items.find(a => a.article_id === articleId);
      return {
        liked: false,
        likes: Math.max(0, article?.likes || 0)
      };
    }
    try {
      const res = await http.get(urls.likes.status(articleId));
      return {
        liked: res.liked || false,
        likes: Math.max(0, res.likes || 0)
      };
    } catch {
      const article = items.find(a => a.article_id === articleId);
      return {
        liked: false,
        likes: Math.max(0, article?.likes || 0)
      };
    }
  }

  // 加载所有文章的点赞状态
  async function loadAllLikeStates() {
    const states = {};
    for (const article of items) {
      states[article.article_id] = await loadLikeStatus(article.article_id);
    }
    likeStates = states;
  }

  // 加载单篇文章的收藏状态
  async function loadFavoriteStatus(articleId) {
    if (!user) return false;
    try {
      const res = await http.get(urls.favorites.status(articleId));
      return res.favorited || false;
    } catch {
      return false;
    }
  }

  // 加载所有文章的收藏状态
  async function loadAllFavoriteStates() {
    const states = {};
    for (const article of items) {
      states[article.article_id] = await loadFavoriteStatus(article.article_id);
    }
    favoriteStates = states;
  }

  // 点赞状态改变回调
  function handleLikeChange(articleId, newState) {
    likeStates[articleId] = newState;
    likeStates = { ...likeStates };
  }

  // 收藏状态改变回调
  function handleFavoriteChange(articleId, newState) {
    favoriteStates[articleId] = newState;
    favoriteStates = { ...favoriteStates };
  }

  async function unfavorite(articleId) {
    try {
      await http.del(urls.favorites.remove(articleId));
      await loadFavorites();
    } catch (e) {
      alert(e.message || "Failed to remove from favorites");
    }
  }

  function handleSort() {
    loadFavorites();
  }

  onMount(async () => {
    await loadFavorites();
    if (items.length > 0) {
      await loadAllLikeStates();
      await loadAllFavoriteStates();
    }
  });

  // Unused function removed - plainExcerpt
</script>

<svelte:head><title>My Favorites</title></svelte:head>

<div class="favorites_wrapper">
  <div class="favorites_header">
    <h1 class="page_title">My Favorites</h1>
    <p class="page_subtitle">Your collection of favorite articles</p>
  </div>

  {#if loading}
    <div class="loading-container">
      <div class="loading-spinner"></div>
      <p>Loading favorites...</p>
    </div>
  {:else if error}
    <div class="error-container">
      <div class="error-card">
        <p class="error-message">{error}</p>
      </div>
      {#if !user}
        <button class="login-button" on:click={() => goto("/")}>Go to Login</button>
      {/if}
    </div>
  {:else if allItems.length === 0}
    <div class="empty-container">
      <p>No favorite articles yet.</p>
    </div>
  {:else}
    <!-- Controls Section -->
    <section class="controls_section">
      <div class="controls_card">
        <div class="controls">
          <input class="control_input" type="text" bind:value={search} placeholder="Search favorites..." />
          <button class="primary_button" on:click={handleSearch}>Search</button>

          <select class="control_select" bind:value={sortBy} on:change={handleSort}>
            <option value="date">Sort by Favorite Time</option>
            <option value="title">Sort by Title</option>
            <option value="username">Sort by Author</option>
            <option value="likes">Sort by Likes</option>
          </select>
        </div>
      </div>
    </section>

    {#if filteredItems.length === 0}
      <!-- No search results -->
      <div class="empty-container">
        <p>No favorites match your search.</p>
        <button class="browse-button" on:click={() => { search = ""; handleSearch(); }}>Clear Search</button>
      </div>
    {:else}
      <!-- Articles Grid -->
      <div class="articles_grid">
        {#each items as art (art.article_id)}
          <ArticleCard
            article={{
              id: art.article_id,
              article_id: art.article_id,
              title: art.title,
              content: art.content,
              created_at: art.created_at,
              header_image: art.header_image,
              username: art.username,
              user_id: art.user_id,
              profile_pic_url: art.profile_pic_url,
              avatar_url: art.avatar_url
            }}
            likeState={likeStates[art.article_id]}
            favoriteState={favoriteStates[art.article_id]}
            onLikeChange={handleLikeChange}
            onFavoriteChange={handleFavoriteChange}
            showUnfavoriteButton={true}
            onUnfavorite={unfavorite}
          />
        {/each}
      </div>
    {/if}

    <!-- Pagination -->
    {#if totalPages > 1}
      <div class="pagination">
        <button
          class="pagination-button"
          on:click={() => goToPage(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <svg class="pagination-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M15 18l-6-6 6-6"></path>
          </svg>
          Previous
        </button>

        <div class="pagination-numbers">
          {#each Array(totalPages) as _, i}
            {#if i + 1 === 1 || i + 1 === totalPages || Math.abs(i + 1 - currentPage) <= 2}
              <button
                class="pagination-number {currentPage === i + 1 ? 'active' : ''}"
                on:click={() => goToPage(i + 1)}
              >
                {i + 1}
              </button>
            {:else if Math.abs(i + 1 - currentPage) === 3}
              <span class="pagination-ellipsis">...</span>
            {/if}
          {/each}
        </div>

        <button
          class="pagination-button"
          on:click={() => goToPage(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Next
          <svg class="pagination-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M9 18l6-6-6-6"></path>
          </svg>
        </button>
      </div>

      <div class="pagination-info">
        Showing {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredItems.length)} of {filteredItems.length} articles
      </div>
    {/if}
  {/if}
</div>

<style>
  @import url('https://fonts.googleapis.com/css2?family=Rock+Salt&display=swap');

  .favorites_wrapper {
    width: 100%;
    min-height: 100vh;
    background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    padding: 2em;
    box-sizing: border-box;
  }

  .favorites_header {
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

  /* Loading State */
  .loading-container {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
    padding: 3rem;
    gap: 2rem;
    z-index: 9999;
  }

  .loading-spinner {
    width: 80px;
    height: 80px;
    border: 6px solid var(--paper-white);
    border-top: 6px solid var(--primary-yellow);
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .loading-container p {
    font-size: 3em;
    color: var(--paper-white);
    font-weight: 700;
    font-family: 'Rock Salt', cursive;
    text-shadow: 0.1em 0.1em 0 var(--ink-black);
    animation: pulse 2s ease-in-out infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.8; transform: scale(1.05); }
  }

  /* Error State */
  .error-container {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
    padding: 3rem;
    gap: 2rem;
    z-index: 9999;
  }

  .error-card {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .error-message {
    font-size: 2.5em;
    text-align: center;
    margin: 0;
    padding: 0.5em 1em;
    background-color: var(--paper-white);
    color: var(--accent-red);
    border: var(--border-stroke, 0.2em) solid var(--ink-black);
    border-radius: 0.5em;
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
    font-family: 'Rock Salt', cursive;
    font-weight: 700;
    animation: shake 0.5s ease;
  }

  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
    20%, 40%, 60%, 80% { transform: translateX(10px); }
  }

  .login-button {
    cursor: pointer;
    margin-top: 20px;
    padding: 0.8rem 2rem;
    font-size: 1rem;
    font-weight: 600;
    color: white;
    background: var(--accent-blue);
    border: 2px solid var(--ink-black);
    border-radius: 0.75rem;
    box-shadow: 0 4px 0 var(--ink-black);
    transition: all 0.2s ease;
  }

  .login-button:hover {
    background: var(--accent-red);
    transform: translateY(-2px);
  }

  .login-button:active {
    transform: translateY(4px);
    box-shadow: 0 0 0 var(--ink-black);
  }

  /* Empty State */
  .empty-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 400px;
    gap: 1.5rem;
    font-size: 4em;
    color: white;
    opacity: 0.7;
    font-family: 'Rock Salt', cursive;
  }

  .browse-button {
    cursor: pointer;
    padding: 0.8rem 2rem;
    font-size: 1rem;
    font-weight: 600;
    color: var(--ink-black);
    background: var(--primary-yellow);
    border: 2px solid var(--ink-black);
    border-radius: 0.75rem;
    box-shadow: 0 4px 0 var(--ink-black);
    transition: all 0.2s ease;
  }

  .browse-button:hover {
    background: var(--accent-red);
    color: var(--paper-white);
    transform: translateY(-2px);
  }

  .browse-button:active {
    transform: translateY(4px);
    box-shadow: 0 0 0 var(--ink-black);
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

  /* Articles Grid */
  .articles_grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6em;
    max-width: 1600px;
    margin: 0 auto;
    padding: 2em;
  }

  /* Pagination */
  .pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 1rem;
    margin: 3rem auto 1rem;
    max-width: 1600px;
  }

  .pagination-button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    font-size: 1rem;
    font-weight: 600;
    color: var(--ink-black);
    background: var(--primary-yellow);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5rem;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
    cursor: pointer;
    transition: all 0.2s ease;
    font-family: inherit;
  }

  .pagination-button:hover:not(:disabled) {
    background: var(--accent-blue);
    color: var(--paper-white);
    transform: translateY(-2px);
    box-shadow: 0.3em 0.3em 0 var(--ink-black);
  }

  .pagination-button:active:not(:disabled) {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  .pagination-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    background: #e0e0e0;
  }

  .pagination-icon {
    width: 20px;
    height: 20px;
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .pagination-numbers {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .pagination-number {
    width: 2.5rem;
    height: 2.5rem;
    padding: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--ink-black);
    background: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.5rem;
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
    cursor: pointer;
    transition: all 0.2s ease;
    font-family: inherit;
  }

  .pagination-number:hover {
    background: var(--primary-yellow);
    transform: translateY(-2px);
  }

  .pagination-number:active {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  .pagination-number.active {
    background: var(--accent-blue);
    color: var(--paper-white);
    transform: scale(1.1);
  }

  .pagination-ellipsis {
    padding: 0 0.5rem;
    color: var(--ink-black);
    font-weight: bold;
  }

  .pagination-info {
    text-align: center;
    font-size: 0.95em;
    color: var(--ink-black);
    opacity: 0.7;
    margin-bottom: 2rem;
  }

  /* Animations */
  @keyframes slideInFromLeft {
    from {
      opacity: 0;
      transform: translateX(-2em);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  /* Responsive Design */
  @media (max-width: 1500px) {
    .articles_grid {
      gap: 5em;
    }
  }

  @media (max-width: 1450px) {
    .articles_grid {
      gap: 4.5em;
    }
  }

  @media (max-width: 1445px) {
    .articles_grid {
      gap: 4.4em;
    }
  }

  @media (max-width: 1440px) {
    .articles_grid {
      gap: 4.3em;
    }
  }

  @media (max-width: 1430px) {
    .articles_grid {
      gap: 4.2em;
    }
  }

  @media (max-width: 1420px) {
    .articles_grid {
      gap: 4.15em;
    }
  }

  @media (max-width: 1410px) {
    .articles_grid {
      gap: 4.05em;
    }
  }

  @media (max-width: 1400px) {
    .articles_grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 2.5em;
    }

    .favorites_wrapper {
      padding: 1.5em;
    }
  }

  @media (max-width: 1000px) {
    .articles_grid {
      gap: 2em;
    }
  }

  @media (max-width: 900px) {
    .articles_grid {
      gap: 1.5em;
    }
  }

  @media (max-width: 768px) {
    .articles_grid {
      grid-template-columns: 1fr;
      gap: 1.5em;
      place-items: center;
    }

    .favorites_wrapper {
      padding: 1em;
    }

    .page_title {
      font-size: 2.5em;
    }

    .page_subtitle {
      font-size: 1.1em;
    }

    .favorites_header {
      margin-bottom: 2em;
    }

    .controls {
      flex-direction: column;
      align-items: stretch;
    }

    .control_input {
      min-width: 100%;
    }

    .primary_button,
    .control_select {
      width: 100%;
    }

    .pagination {
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .pagination-button {
      padding: 0.6rem 1rem;
      font-size: 0.9rem;
    }

    .pagination-numbers {
      order: 3;
      width: 100%;
      justify-content: center;
      margin-top: 0.5rem;
    }

    .pagination-number {
      width: 2.2rem;
      height: 2.2rem;
      font-size: 0.9rem;
    }
  }

  @media (max-width: 640px) {
    .favorites_wrapper {
      padding: 1em;
    }

    .articles_grid {
      gap: 1.2em;
      padding: 1.5em;
    }

    .controls_card {
      padding: 1.2em;
    }

    .control_input {
      font-size: 0.95em;
      padding: 0.55em 0.75em;
    }

    .primary_button,
    .control_select {
      font-size: 0.95em;
      padding: 0.55em 1.1em;
    }

    .pagination-button {
      padding: 0.65rem 1.2rem;
      font-size: 0.95rem;
    }

    .pagination-number {
      width: 2.3rem;
      height: 2.3rem;
      font-size: 0.95rem;
    }

    .loading-container p {
      font-size: 2.5em;
    }

    .error-message {
      font-size: 2em;
    }

    .empty-container {
      font-size: 3.5em;
    }
  }

  @media (max-width: 480px) {
    .favorites_wrapper {
      padding: 0.8em;
    }

    .articles_grid {
      gap: 1em;
      padding: 1em;
    }

    .page_title {
      font-size: 2em;
    }

    .page_subtitle {
      font-size: 1em;
    }

    .control_input,
    .primary_button,
    .control_select {
      font-size: 0.9em;
    }

    .controls_card {
      padding: 1em;
    }

    .pagination-button {
      padding: 0.6rem 1rem;
      font-size: 0.9rem;
    }

    .pagination-number {
      width: 2.2rem;
      height: 2.2rem;
      font-size: 0.9rem;
    }

    .loading-container p {
      font-size: 2em;
    }

    .error-message {
      font-size: 1.8em;
    }

    .empty-container {
      font-size: 3em;
    }

    .browse-button,
    .login-button {
      font-size: 0.9rem;
      padding: 0.7rem 1.8rem;
    }
  }

  @media (max-width: 360px) {
    .favorites_wrapper {
      padding: 0.6em;
    }

    .articles_grid {
      gap: 0.8em;
      padding: 0.8em;
    }

    .page_title {
      font-size: 1.8em;
    }

    .page_subtitle {
      font-size: 0.9em;
    }

    .control_input,
    .primary_button,
    .control_select {
      font-size: 0.85em;
      padding: 0.5em 0.9em;
    }

    .controls_card {
      padding: 0.8em;
    }

    .pagination-button {
      padding: 0.5rem 0.8rem;
      font-size: 0.85rem;
    }

    .pagination-icon {
      width: 16px;
      height: 16px;
    }

    .pagination-number {
      width: 2rem;
      height: 2rem;
      font-size: 0.85rem;
    }

    .loading-container p {
      font-size: 1.8em;
    }

    .error-message {
      font-size: 1.5em;
      padding: 0.4em 0.8em;
    }

    .empty-container {
      font-size: 2.5em;
    }

    .browse-button,
    .login-button {
      font-size: 0.85rem;
      padding: 0.6rem 1.5rem;
    }
  }
</style>

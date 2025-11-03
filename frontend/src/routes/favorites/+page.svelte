<script>
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import LoginPrompt from "$lib/components/LoginPrompt.svelte";
  import ArticleCard from "$lib/components/ArticleCard.svelte";

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  let items = [];
  let loading = true;
  let error = null;

  let sortBy = "date";
  let limit = 10;
  let offset = 0;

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
        error = "请先登录查看您的收藏夹";
        items = [];
        return;
      }
      const data = await http.get(urls.favorites.my({ sortBy, limit, offset }));
      items = Array.isArray(data) ? data : [];
    } catch (e) {
      error = e.message || "加载收藏夹失败";
      items = [];
    } finally {
      loading = false;
    }
  }

  async function unfavorite(articleId) {
    try {
      await http.del(urls.favorites.remove(articleId));
      await loadFavorites();
    } catch (e) {
      alert(e.message || "取消收藏失败");
    }
  }

  function nextPage() {
    offset += limit;
    loadFavorites();
  }
  function prevPage() {
    offset = Math.max(0, offset - limit);
    loadFavorites();
  }

  onMount(loadFavorites);

  function plainExcerpt(html = "", max = 200) {
    try {
      const text = String(html)
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      return text.length > max ? text.slice(0, max) + "..." : text;
    } catch {
      return "";
    }
  }
</script>

<svelte:head><title>我的收藏夹</title></svelte:head>

<h1>我的收藏夹</h1>

<div class="controls">
  <select bind:value={sortBy} on:change={loadFavorites}>
    <option value="date">按收藏时间</option>
    <option value="title">按标题</option>
    <option value="username">按作者</option>
    <option value="likes">按点赞数</option>
  </select>

  <label style="display:flex;align-items:center;gap:6px;">
    每页
    <select
      bind:value={limit}
      on:change={() => {
        offset = 0;
        limit = Number(limit);
        loadFavorites();
      }}
    >
      <option value="5">5</option>
      <option value="10">10</option>
      <option value="20">20</option>
    </select>
    篇
  </label>
</div>

{#if loading}
  <p>加载中...</p>
{:else if error}
  {#if !user}
    <LoginPrompt message={error} />
  {:else}
    <div class="error">
      <p>{error}</p>
    </div>
  {/if}
{:else if items.length === 0}
  <p>暂无收藏文章。</p>
{:else}
  <div class="article-list">
    {#each items as art}
      <div class="favorite-article-container">
        <!-- 使用与用户资料页面相同的ArticleCard组件 -->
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
        <div class="unfavorite-button">
          <button on:click={() => unfavorite(art.article_id)}>取消收藏</button>
        </div>
      </div>
    {/each}
  </div>
{/if}

<!-- 将分页按钮移到条件判断外，只要不是加载中或出错状态就显示 -->
{#if !loading && !error && user}
  <div class="pager">
    <button on:click={prevPage} disabled={offset === 0}>上一页</button>
    <button on:click={nextPage} disabled={items.length < limit}>下一页</button>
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
  
  /* 与用户资料页面相同的文章列表容器样式 */
  .article-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  
  /* 收藏文章容器样式 */
  .favorite-article-container {
    display: flex;
    flex-direction: column;
  }
  
  /* 取消收藏按钮样式 */
  .unfavorite-button {
    display: flex;
    gap: 8px;
    margin-top: 0.5rem;
  }
  
  /* 文章卡片样式已由ArticleCard组件处理 */
  .pager {
    display: flex;
    gap: 8px;
    margin-top: 2rem;
  }
  
  .error {
    background-color: #fee;
    border: 1px solid #fcc;
    padding: 1rem;
    border-radius: 4px;
  }
</style>

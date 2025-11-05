<script>
  import { goto } from '$app/navigation';
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  export let article;
  export let showUnfavoriteButton = false;
  export let onUnfavorite = null;

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  // 格式化日期函数 - 使用新西兰时区
  function formatDate(dateString) {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-NZ', {
        timeZone: 'Pacific/Auckland',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (e) {
      return '';
    }
  }

  // 计算阅读时间
  function calculateReadTime(content) {
    if (!content) return "1 min read";
    const wordsPerMinute = 200;
    const wordCount = content.replace(/<[^>]*>/g, " ").split(/\s+/).length;
    const minutes = Math.ceil(wordCount / wordsPerMinute);
    return `${minutes} min read`;
  }

  // 安全获取文章ID
  function getArticleId() {
    return article.id ?? article.article_id;
  }

  // 生成摘要
  function generateAbstract(content, maxLength = 150) {
    if (!content) return "";
    try {
      // Create a temporary div element to decode HTML entities
      const div = document.createElement('div');
      div.innerHTML = String(content);
      // Get text content which will have entities decoded and tags removed
      const text = (div.textContent || div.innerText || '')
        .replace(/\s+/g, ' ')
        .trim();
      return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
    } catch {
      return "";
    }
  }

  // 处理图片路径
  function processImagePath(imagePath) {
    if (!imagePath) return "";
    if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
      return imagePath;
    }
    return BASE + imagePath;
  }

  // 处理头像URL
  function avatarUrl(url) {
    if (!url) return "/default-avatar.svg";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  // 点击卡片跳转
  function handleArticleClick(articleId) {
    goto(`/ArticleDetails?id=${articleId}`);
  }

  // 点击头像跳转到用户profile页面
  function handleAvatarClick(event) {
    event.stopPropagation(); // 阻止事件冒泡，避免触发文章跳转
    const userId = article.user_id;
    if (userId) {
      goto(`/profile?userId=${userId}`);
    }
  }

  // 取消收藏
  function handleUnfavorite() {
    if (onUnfavorite) {
      onUnfavorite(getArticleId());
    }
  }

  // 暂时注释掉点赞、评论、收藏数量相关函数
  // // 提取点赞数量，支持多种可能的字段名，确保返回数字
  // function getLikesCount() {
  //   const value = article.likes_count ?? article.likes ?? 0;
  //   return Number(value) || 0;
  // }

  // // 提取评论数量，支持多种可能的字段名，确保返回数字
  // function getCommentsCount() {
  //   const value = article.comments_count ?? article.comments ?? 0;
  //   return Number(value) || 0;
  // }

  // // 提取收藏数量，支持多种可能的字段名，确保返回数字
  // function getFavoritesCount() {
  //   const value = article.favorites_count ?? article.favorites ?? 0;
  //   return Number(value) || 0;
  // }
</script>

<div class="article_card" role="article" aria-labelledby="card_title_{getArticleId()}">
  <div class="card_header">
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
    <img
      src={avatarUrl(article.avatar_url || article.profile_pic_url)}
      alt="{article.username}'s avatar"
      class="card_avatar clickable"
      on:click={handleAvatarClick}
      role="button"
      tabindex="0"
    />
    <div class="card_user_info">
      <p class="card_title" id="card_title_{getArticleId()}">{article.title || 'Untitled'}</p>
      <p class="card_username">@{article.username || 'Unknown'}</p>
    </div>
  </div>

  <div class="card_content">
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <div
      class="card_image_container"
      style="aspect-ratio: 1;"
      on:click={() => handleArticleClick(getArticleId())}
      role="button"
      tabindex="0"
      on:keydown={(e) => e.key === 'Enter' && handleArticleClick(getArticleId())}
    >
      <img
        src={processImagePath(article.header_image)}
        alt="Article Image for {article.title}"
        class="card_image"
      />
    </div>
    <p class="card_caption">{generateAbstract(article.content, 150)}</p>
  </div>

  <div class="card_meta">
    <span class="publish_date">{formatDate(article.created_at)}</span>
    <span class="read_time">{calculateReadTime(article.content)}</span>
  </div>

  <div class="card_actions">
    <button class="action_button like_button" aria-label="Like Post">
      <svg class="action_button_icon" viewBox="0 0 24 24">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path>
      </svg>
    </button>

    <button class="action_button comment_button" aria-label="Comment on Post">
      <svg class="action_button_icon" viewBox="0 0 24 24">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
    </button>

    <button class="action_button favorite_button" aria-label="Favorite Post">
      <svg class="action_button_icon" viewBox="0 0 24 24">
        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"></path>
      </svg>
    </button>
  </div>

  {#if showUnfavoriteButton}
    <div class="unfavorite_section">
      <button class="unfavorite_button" on:click={handleUnfavorite}>
        Remove from Favorites
      </button>
    </div>
  {/if}
</div>

<style>
  .article_card {
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 1em;
    box-shadow: 0.8em 0.8em 0 var(--ink-black);
    padding: 1.2em;
    display: flex;
    flex-direction: column;
    width: 400px;
    min-height: 500px;
    transition:
      transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
      box-shadow 0.2s ease;
    transform-origin: bottom left;
  }

  .article_card:hover {
    transform: translateY(-0.6em) rotate(-2deg);
    box-shadow: 0.8em 0.8em 0 0.1em var(--accent-red);
  }

  .card_header {
    display: flex;
    align-items: center;
    margin-bottom: 1em;
    flex-shrink: 0;
  }

  .card_avatar {
    width: 2.5em;
    height: 2.5em;
    background-color: var(--primary-yellow);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 50%;
    margin-right: 0.8em;
    flex-shrink: 0;
    transition: transform 0.3s ease;
    object-fit: cover;
  }

  .card_avatar.clickable {
    cursor: pointer;
  }

  .card_avatar.clickable:hover {
    transform: scale(1.15);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  }

  .article_card:hover .card_avatar {
    transform: scale(1.1);
  }

  .card_user_info {
    flex: 1;
    min-width: 0;
  }

  .card_title {
    font-size: 1.1em;
    font-weight: bold;
    color: var(--ink-black);
    margin: 0 0 0.2em 0;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .card_username {
    font-size: 0.9em;
    color: var(--ink-black);
    margin: 0;
    opacity: 0.7;
  }

  .card_content {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .card_image_container {
    position: relative;
    width: calc(100% - 0.4em);
    margin: 0.2em 0.2em 1em 0.2em;
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.8em;
    overflow: hidden;
    cursor: pointer;
    transition: transform 0.3s ease;
  }

  .card_image_container:hover {
    transform: skewX(-3deg) scale(1.02);
  }

  .card_image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .card_caption {
    position: relative;
    background-color: var(--paper-white);
    border: var(--border-stroke) solid var(--ink-black);
    border-radius: 0.8em;
    padding: 1em 1.5em 1.5em 1.5em;
    margin: 0 0 1em 0;
    font-size: 0.95em;
    line-height: 1.5;
    color: var(--ink-black);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    min-height: 0;
  }

  .card_caption::after {
    content: "";
    position: absolute;
    bottom: -0.6em;
    left: 1.5em;
    width: 0;
    height: 0;
    border: 0.5em solid var(--ink-black);
    border-color: var(--ink-black) transparent transparent transparent;
  }

  .card_caption::before {
    content: "";
    position: absolute;
    bottom: -0.4em;
    left: 1.6em;
    width: 0;
    height: 0;
    border: 0.4em solid var(--paper-white);
    border-color: var(--paper-white) transparent transparent transparent;
  }

  .card_meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1em;
    padding: 0 0.5em;
    font-size: 0.85em;
    color: var(--ink-black);
    opacity: 0.7;
  }

  .publish_date,
  .read_time {
    font-weight: 500;
  }

  .card_actions {
    display: flex;
    justify-content: space-around;
    margin-top: auto;
    padding-top: 0.4em;
    flex-shrink: 0;
  }

  .action_button {
    background-color: var(--primary-yellow);
    border: var(--border-stroke) solid var(--ink-black);
    padding: 0.4em;
    cursor: pointer;
    border-radius: 0.4em;
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease,
      background-color 0.2s ease;
  }

  .action_button:hover {
    background-color: var(--accent-red);
  }

  .action_button:active {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  .action_button_icon {
    width: 1.1em;
    height: 1.1em;
    stroke-width: 3;
    stroke: var(--ink-black);
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    display: block;
  }

  .action_button:hover .action_button_icon {
    stroke: var(--paper-white);
  }

  .like_button:hover .action_button_icon {
    fill: var(--paper-white);
  }

  .unfavorite_section {
    margin-top: 1em;
    padding-top: 1em;
    border-top: var(--border-stroke) solid var(--ink-black);
  }

  .unfavorite_button {
    width: 100%;
    padding: 0.6em 1.2em;
    background-color: var(--accent-red);
    border: var(--border-stroke) solid var(--ink-black);
    color: var(--paper-white);
    border-radius: 0.5em;
    cursor: pointer;
    font-weight: 600;
    box-shadow: 0.2em 0.2em 0 var(--ink-black);
    transition: transform 0.1s ease, box-shadow 0.1s ease;
  }

  .unfavorite_button:hover {
    background-color: #c0392b;
  }

  .unfavorite_button:active {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }
</style>
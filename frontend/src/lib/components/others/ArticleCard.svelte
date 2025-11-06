<script>
  import { goto } from '$app/navigation';
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import TagList from "$lib/components/tags/TagList.svelte";

  export let article;
  export let showUnfavoriteButton = false;
  export let onUnfavorite = null;
  export let likeState = null; // { liked: boolean, likes: number }
  export let onLikeChange = null;

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  // 获取当前用户
  function getCurrentUser() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      return JSON.parse(atob(token.split(".")[1]));
    } catch {
      return null;
    }
  }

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

  // 切换点赞
  async function toggleLike(event) {
    event.stopPropagation();

    const user = getCurrentUser();
    if (!user) {
      goto("/");
      return;
    }

    try {
      const data = await http.post(urls.likes.like(getArticleId()), {});

      if (onLikeChange) {
        onLikeChange(getArticleId(), {
          liked: data.liked,
          likes: Math.max(0, data.likes || 0)
        });
      }
    } catch (err) {
      console.error("Toggle like failed:", err);
    }
  }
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
    <button
      class="action_button like_button {likeState?.liked ? 'liked' : ''}"
      aria-label="Like Post"
      on:click={toggleLike}
    >
      <svg class="action_button_icon" viewBox="0 0 24 24">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
      </svg>
      <span class="like_count">{likeState?.likes || 0}</span>
    </button>

    <div class="tags_container">
      <TagList articleId={getArticleId()} compact={true} clickable={false} />
    </div>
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
    justify-content: space-between;
    align-items: center;
    margin-top: auto;
    padding-top: 0.4em;
    flex-shrink: 0;
    gap: 0.5em;
  }

  .tags_container {
    flex: 1;
    display: flex;
    justify-content: flex-end;
    overflow: hidden;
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
    display: flex;
    align-items: center;
    gap: 0.3em;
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

  /* 点赞按钮样式 */
  .like_button {
    position: relative;
  }

  .like_button.liked {
    background-color: var(--accent-red);
  }

  .like_button.liked .action_button_icon {
    fill: var(--paper-white);
    stroke: var(--paper-white);
  }

  .like_button:hover .action_button_icon {
    fill: var(--paper-white);
  }

  .like_count {
    font-size: 0.85em;
    font-weight: 600;
    color: var(--ink-black);
    transition: color 0.2s ease;
  }

  .like_button:hover .like_count,
  .like_button.liked .like_count {
    color: var(--paper-white);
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

  @media (max-width: 1024px) {
    .article_card {
      width: 350px;
      min-height: 450px;
      padding: 1em;
    }

    .card_title {
      font-size: 1em;
    }

    .card_username {
      font-size: 0.85em;
    }

    .card_caption {
      font-size: 0.9em;
      padding: 0.9em 1.2em 1.2em 1.2em;
    }
  }

  @media (max-width: 768px) {
    .article_card {
      width: 100%;
      max-width: 500px;
      min-height: 400px;
      padding: 0.9em;
    }

    .card_avatar {
      width: 2.2em;
      height: 2.2em;
      margin-right: 0.6em;
    }

    .card_title {
      font-size: 0.95em;
    }

    .card_username {
      font-size: 0.8em;
    }

    .card_image_container {
      margin: 0.2em 0.2em 0.8em 0.2em;
    }

    .card_caption {
      font-size: 0.85em;
      padding: 0.8em 1em 1em 1em;
      -webkit-line-clamp: 3;
    }

    .card_meta {
      font-size: 0.8em;
      margin-bottom: 0.8em;
    }

    .action_button {
      padding: 0.35em;
    }

    .action_button_icon {
      width: 1em;
      height: 1em;
    }

    .like_count {
      font-size: 0.8em;
    }
  }

  @media (max-width: 480px) {
    .article_card {
      width: 100%;
      min-height: 350px;
      padding: 0.8em;
      box-shadow: 0.6em 0.6em 0 var(--ink-black);
    }

    .article_card:hover {
      transform: translateY(-0.4em) rotate(-1deg);
      box-shadow: 0.6em 0.6em 0 0.1em var(--accent-red);
    }

    .card_avatar {
      width: 2em;
      height: 2em;
      margin-right: 0.5em;
    }

    .card_title {
      font-size: 0.9em;
    }

    .card_username {
      font-size: 0.75em;
    }

    .card_image_container {
      margin: 0.1em 0.1em 0.6em 0.1em;
    }

    .card_caption {
      font-size: 0.8em;
      padding: 0.7em 0.9em 0.9em 0.9em;
      -webkit-line-clamp: 2;
    }

    .card_meta {
      font-size: 0.75em;
      margin-bottom: 0.6em;
      flex-direction: column;
      gap: 0.3em;
      align-items: flex-start;
    }

    .action_button {
      padding: 0.3em;
      gap: 0.25em;
    }

    .action_button_icon {
      width: 0.9em;
      height: 0.9em;
    }

    .like_count {
      font-size: 0.75em;
    }

    .unfavorite_button {
      padding: 0.5em 1em;
      font-size: 0.9em;
    }
  }
</style>
<script>
  // 页面挂载钩子（初始化加载点赞状态）
  import { onMount } from "svelte";
  // 统一封装的 HTTP 客户端（自动带 token、统一错误处理）
  import { makeClient } from "$lib/js/http.js";
  // 统一的 API 路径配置（likes 与 articles 的接口）
  import urls from "$lib/js/api-urls.js";
  // 确认对话框组件
  import ConfirmDialog from "./ConfirmDialog.svelte";

  // 外部传入：当前文章的 id
  export let articleId;

  // 创建 HTTP 客户端实例
  const http = makeClient();

  // 组件本地状态：
  // liked：当前用户是否已点赞；likes：点赞总数；busy：请求进行中避免重复点击
  let liked = false;
  let likes = 0;
  let busy = false;
  // 控制登录确认对话框的显示
  let showLoginConfirm = false;

  // 加载初始点赞状态：
  // 优先调用 likes.status 获取是否已点赞与总数；
  // 若未登录或接口报错，则降级为读取文章详情里的点赞数，仅展示不带"已点赞"态
  async function load() {
    try {
      // 首先检查用户是否已登录
      const token = localStorage.getItem("token");

      if (token) {
        // 已登录用户：尝试获取点赞状态和数量
        try {
          const data = await http.get(urls.likes.status(articleId));
          liked = data.liked;
          likes = data.likes;
        } catch (likeStatusError) {
          console.warn("Failed to get like status, using fallback:", likeStatusError);
          // 降级到文章详情接口
          await loadFromArticleDetail();
        }
      } else {
        // 未登录用户：直接使用文章详情接口获取点赞数
        await loadFromArticleDetail();
      }
    } catch (e) {
      console.error("Failed to load like info:", e);
      // 保持默认值（0/false）
    }
  }

  // 从文章详情获取点赞数的辅助函数
  async function loadFromArticleDetail() {
    try {
      const art = await http.get(urls.articles.detail(articleId));
      likes = Math.max(0, art.likes || 0); // 确保点赞数不为负
      liked = false; // 未登录用户默认未点赞
    } catch (detailError) {
      console.warn("Failed to get article detail:", detailError);
    }
  }

  // 点赞/取消点赞：
  // 1) 要求已登录（有 token），否则显示确认对话框并询问是否跳转到登录页
  // 2) busy 防重复提交
  async function toggle() {
    const token = localStorage.getItem("token");
    if (!token) {
      // 显示登录确认对话框，代替alert和直接跳转
      showLoginConfirm = true;
      return;
    }
    if (busy) return;
    busy = true;
    try {
      // 调用点赞/取消点赞API
      const data = await http.post(urls.likes.like(articleId), {});

      // 使用后端返回的完整数据更新本地状态
      liked = data.liked;
      likes = Math.max(0, data.likes || 0); // 确保点赞数不为负数
    } catch (e) {
      console.error("Like operation failed:", e);
      // 不使用alert，而是重新加载最新的点赞状态
      await load();
    } finally {
      busy = false;
    }
  }

  // 处理用户确认登录
  function handleLoginConfirm() {
    window.location.href = "/";
  }

  // 处理用户取消登录
  function handleLoginCancel() {
    // 仅关闭对话框，无需其他操作
  }

  // 组件挂载后加载点赞状态
  onMount(load);
</script>

<!-- 点赞按钮：使用 ArticleDetailPage 样式 -->
<div class="like_button_wrapper">
  
  <button
    class="action_button like_button"
    class:liked={liked}
    on:click={toggle}
    disabled={busy}
  >
    <svg class="action_button_icon" viewBox="0 0 24 24">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
    </svg>
  </button>

  <!-- 点赞数工具提示 -->
  <div class="like_tooltip">
    <span class="like_count">{likes} {likes === 1 ? 'Like' : 'Likes'}</span>
  </div>
</div>

<!-- 登录确认对话框 -->
<ConfirmDialog
  bind:isOpen={showLoginConfirm}
  title="Login Required"
  message="Please login first to like. Go to login page?"
  confirmText="Login"
  cancelText="Cancel"
  on:confirm={handleLoginConfirm}
  on:cancel={handleLoginCancel}
/>

<style>
  /* Wrapper for positioning tooltip */
  .like_button_wrapper {
    position: relative;
    display: inline-flex;
  }

  /* Button styles matching ArticleDetailPage */
  .action_button {
    background-color: var(--primary-yellow);
    border: var(--border-stroke) solid var(--ink-black);
    padding: 0.8em;
    cursor: pointer;
    border-radius: 0.5em;
    box-shadow: 0.15em 0.15em 0 var(--ink-black);
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease,
      background-color 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .action_button:hover {
    background-color: var(--accent-red);
  }

  .action_button:active {
    transform: translate(0.15em, 0.15em);
    box-shadow: none;
  }

  .action_button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* Liked state - filled heart */
  .action_button.liked {
    background-color: var(--accent-red);
  }

  .action_button_icon {
    width: 1.3em;
    height: 1.3em;
    stroke-width: 2.5;
    stroke: var(--ink-black);
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    display: block;
    transition: fill 0.2s ease, stroke 0.2s ease;
  }

  .action_button:hover .action_button_icon {
    stroke: var(--paper-white);
    fill: var(--paper-white);
  }

  .action_button.liked .action_button_icon {
    fill: var(--paper-white);
    stroke: var(--paper-white);
  }

  /* Tooltip styles - matching reference code */
  .like_tooltip {
    width: fit-content;
    min-width: 80px;
    height: 20px;
    border-radius: 70px;
    position: absolute;
    background: #fff;
    z-index: 10;
    padding: 15px 25px;
    box-shadow: 0 10px 30px rgba(65, 72, 86, 0.15);
    opacity: 1;
    left: -150px;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    justify-content: center;
    align-items: center;
    transition: opacity 0.15s ease-in, left 0.15s ease-in;
    pointer-events: none;
  }

  /* Arrow pointing to button */
  .like_tooltip::after {
    content: "";
    width: 14px;
    height: 14px;
    background: #fff;
    border-radius: 3px;
    position: absolute;
    right: -5px;
    top: 50%;
    margin-top: -7px;
    transform: rotate(45deg);
    z-index: 0;
  }

  .like_count {
    position: relative;
    font-size: 0.9em;
    font-weight: 600;
    color: #414856;
    white-space: nowrap;
    z-index: 1;
  }

  /* Show tooltip with animation when user clicks like button */
  .action_button.liked ~ .like_tooltip {
    animation: stretch-animation 1s ease-out forwards 0.15s;
  }

  /* Stretch animation from reference code */
  @keyframes stretch-animation {
    0% {
      transform: translateY(-50%) scale(1, 1);
    }
    10% {
      transform: translateY(-50%) scale(1.1, 0.9);
    }
    30% {
      transform: translateY(-50%) scale(0.9, 1.1);
    }
    50% {
      transform: translateY(-50%) scale(1.05, 0.95);
    }
    100% {
      transform: translateY(-50%) scale(1, 1);
    }
  }

  /* Responsive Design */
  @media (max-width: 1024px) {
    .action_button {
      padding: 0.75em;
    }

    .action_button_icon {
      width: 1.25em;
      height: 1.25em;
    }

    .like_tooltip {
      min-width: 75px;
      height: 18px;
      padding: 13px 22px;
      left: -140px;
    }

    .like_count {
      font-size: 0.85em;
    }

    .like_tooltip::after {
      width: 13px;
      height: 13px;
      margin-top: -6.5px;
      right: -4.5px;
    }
  }

  @media (max-width: 768px) {
    .action_button {
      padding: 0.7em;
    }

    .action_button_icon {
      width: 1.2em;
      height: 1.2em;
    }

    .like_tooltip {
      min-width: 70px;
      height: 16px;
      padding: 11px 18px;
      left: -120px;
    }

    .like_count {
      font-size: 0.8em;
    }

    .like_tooltip::after {
      width: 12px;
      height: 12px;
      margin-top: -6px;
      right: -4px;
    }
  }

  @media (max-width: 640px) {
    /* Tooltip repositioned to top to prevent overflow on smaller screens */
    .like_tooltip {
      min-width: 60px;
      max-width: 80px;
      height: 14px;
      padding: 9px 12px;
      left: auto;
      right: auto;
      top: auto;
      bottom: calc(100% + 8px);
      transform: translateX(0);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      /* Position tooltip above button, centered */
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
    }

    .like_count {
      font-size: 0.75em;
    }

    .like_tooltip::after {
      width: 10px;
      height: 10px;
      left: 50%;
      top: auto;
      bottom: -4px;
      right: auto;
      margin-top: 0;
      margin-left: -5px;
    }

    /* Update animation for top position */
    .action_button.liked ~ .like_tooltip {
      animation: stretch-animation-top 1s ease-out forwards 0.15s;
    }
  }

  @media (max-width: 480px) {
    /* Match ArticleDetailPage button size */
    .action_button {
      padding: 0.6em;
      min-width: 42px;
      min-height: 42px;
    }

    .action_button_icon {
      width: 1.1em;
      height: 1.1em;
    }

    .like_tooltip {
      min-width: 50px;
      max-width: 70px;
      height: 11px;
      padding: 7px 10px;
      bottom: calc(100% + 6px);
    }

    .like_count {
      font-size: 0.65em;
    }

    .like_tooltip::after {
      width: 8px;
      height: 8px;
      bottom: -3px;
      margin-left: -4px;
    }
  }

  @keyframes stretch-animation-top {
    0% {
      transform: translateX(-50%) scale(1, 1);
    }
    10% {
      transform: translateX(-50%) scale(1.1, 0.9);
    }
    30% {
      transform: translateX(-50%) scale(0.9, 1.1);
    }
    50% {
      transform: translateX(-50%) scale(1.05, 0.95);
    }
    100% {
      transform: translateX(-50%) scale(1, 1);
    }
  }

  @media (max-width: 360px) {
    /* Match ArticleDetailPage button size */
    .action_button {
      padding: 0.55em;
      min-width: 40px;
      min-height: 40px;
    }

    .action_button_icon {
      width: 1em;
      height: 1em;
    }

    .like_tooltip {
      min-width: 45px;
      max-width: 65px;
      height: 10px;
      padding: 6px 8px;
      bottom: calc(100% + 5px);
    }

    .like_count {
      font-size: 0.6em;
    }

    .like_tooltip::after {
      width: 7px;
      height: 7px;
      bottom: -2.5px;
      margin-left: -3.5px;
    }
  }
</style>

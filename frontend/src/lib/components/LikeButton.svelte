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
  // Sprint 2 修改了部分代码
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
          console.warn("获取点赞状态失败，使用降级方案:", likeStatusError);
          // 降级到文章详情接口
          await loadFromArticleDetail();
        }
      } else {
        // 未登录用户：直接使用文章详情接口获取点赞数
        await loadFromArticleDetail();
      }
    } catch (e) {
      console.error("加载点赞信息失败:", e);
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
      console.warn("获取文章详情失败:", detailError);
    }
  }
  // Sprint 2 修改了部分代码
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
      // 保存当前点赞状态，用于错误恢复
      const prevLiked = liked;
      
      // 调用点赞/取消点赞API
      const data = await http.post(urls.likes.like(articleId), {});
      
      // 使用后端返回的完整数据更新本地状态
      liked = data.liked;
      likes = Math.max(0, data.likes || 0); // 确保点赞数不为负数
    } catch (e) {
      console.error("点赞操作失败:", e);
      // 不使用alert，而是重新加载最新的点赞状态
      await load();
    } finally {
      busy = false;
    }
  }

  // 处理用户确认登录
  function handleLoginConfirm() {
    window.location.href = "/login";
  }

  // 处理用户取消登录
  function handleLoginCancel() {
    // 仅关闭对话框，无需其他操作
  }

  // 组件挂载后加载点赞状态
  onMount(load);
</script>

<!-- 点赞按钮：显示当前点赞数；根据 liked 展示心形样式；busy 时禁用 -->
<button on:click={toggle} class:liked disabled={busy}>
  {liked ? "❤️" : "🤍"}
  {likes}
</button>

<!-- 登录确认对话框 -->
<ConfirmDialog
  bind:isOpen={showLoginConfirm}
  title="需要登录"
  message="请先登录后再点赞，是否前往登录页面？"
  confirmText="去登录"
  cancelText="取消"
  on:confirm={handleLoginConfirm}
  on:cancel={handleLoginCancel}
/>

<style>
  /* 按钮基础样式 */
  button {
    border: 1px solid #ccc;
    background: #fff;
    padding: 0.3rem 0.6rem;
    border-radius: 4px;
    cursor: pointer;
  }
  /* 已点赞态样式（浅红背景与边框） */
  button.liked {
    background: #ffe8e8;
    border-color: #ff6b6b;
  }
</style>

<!-- 新建文章页面：标题输入、头图选择、富文本编辑器、发布与反馈 -->
<script>
  // 引入富文本编辑器组件，用于编辑正文内容（HTML）
  import TinyEditor from "$lib/components/TinyEditor.svelte";
  // 引入封装的 HTTP 客户端，带授权头与 JSON/上传封装
  import { makeClient } from "$lib/js/http.js";
  // 引入统一的 API 路径配置（articles.create 等）
  import urls from "$lib/js/api-urls.js";

  const http = makeClient(); // 创建带授权的 HTTP 客户端实例

  // 页面状态：标题、正文、头图文件、发布中状态、错误信息
  let title = "";
  let content = ""; // TinyEditor 双向绑定编辑器内容
  let headerFile = null; // 用户选择的文章头图文件（可选）
  let creating = false; // 发布按钮禁用与"Publishing..."显示依据
  let error = ""; // 错误提示文案

  // 头图选择事件：读取用户选中的图片文件
  function onHeaderSelect(e) {
    headerFile = e.target.files?.[0] || null;
  }

  // 提交发布：表单校验 -> 构造 FormData -> 上传 -> 跳转 -> 异常处理
  async function submit() {
    error = "";
    // 简单必填校验：标题与正文不能为空
    if (!title.trim() || !content.trim()) {
      error = "Title and content are required";
      return;
    }

    try {
      creating = true; // 进入发布中状态，禁用按钮防止重复提交
      const form = new FormData();
      form.append("title", title.trim()); // 标题字段
      form.append("content", content); // 正文字段（HTML）
      if (headerFile) form.append("header_image", headerFile); // 头图（可选）

      // 统一 API：创建文章（含上传），成功后跳转文章列表页
      await http.upload(urls.articles.create, form);
      window.location.href = "/articles/my";
    } catch (e) {
      // 异常情况：显示错误提示
      error = e.message || "Create failed";
    } finally {
      // 无论成功失败都恢复发布中的状态
      creating = false;
    }
  }
</script>

<!-- 设置页面标题（浏览器标签显示） -->
<svelte:head><title>New Article</title></svelte:head>

<div class="page_container">
  <div class="content_wrapper">
    <!-- 页面头部 -->
    <header class="page_header">
      <h1 class="page_title">Write New Article</h1>
      <p class="page_subtitle">Share your thoughts with the world</p>
    </header>

    <!-- 文章创建表单 -->
    <div class="article_form">
      <!-- 标题输入区域 -->
      <div class="form_section">
        <label for="title" class="form_label">Article Title</label>
        <input 
          id="title"
          class="title_input"
          bind:value={title} 
          placeholder="Enter your article title..." 
          required 
        />
      </div>

      <!-- 头图选择区域 -->
      <div class="form_section">
        <label for="header-image" class="form_label">Header Image (Optional)</label>
        <div class="file_input_wrapper">
          <input 
            id="header-image"
            type="file" 
            accept="image/*" 
            on:change={onHeaderSelect}
            class="file_input"
          />
          <div class="file_input_display">
            <svg class="upload_icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7,10 12,15 17,10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            <span class="file_input_text">
              {headerFile ? headerFile.name : "Choose header image"}
            </span>
          </div>
        </div>
      </div>

      <!-- 富文本编辑器区域 -->
      <div class="form_section">
        <label class="form_label">Article Content</label>
        <div class="editor_wrapper">
          <TinyEditor bind:value={content} />
        </div>
      </div>

      <!-- 错误提示 -->
      {#if error}
        <div class="error_message">
          <svg class="error_icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          {error}
        </div>
      {/if}

      <!-- 操作按钮区域 -->
      <div class="form_actions">
        <button 
          class="cancel_button" 
          on:click={() => window.history.back()}
          disabled={creating}
        >
          Cancel
        </button>
        <button 
          class="publish_button" 
          on:click={submit} 
          disabled={creating}
        >
          {#if creating}
            <svg class="loading_icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M21 12a9 9 0 11-6.219-8.56"></path>
            </svg>
            Publishing...
          {:else}
            <svg class="publish_icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
              <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
              <path d="M2 2l7.586 7.586"></path>
              <circle cx="11" cy="11" r="2"></circle>
            </svg>
            Publish Article
          {/if}
        </button>
      </div>
    </div>
  </div>
</div>

<style>
  .page_container {
    min-height: calc(100vh - 80px);
    width: 100%;
    padding: 0;
    display: flex;
    justify-content: center;
    align-items: flex-start;
  }

  .content_wrapper {
    width: 100%;
    background: var(--paper-white);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .page_header {
    background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
    color: white;
    padding: 3rem 1rem 2rem;
    text-align: center;
  }

  .page_title {
    font-size: 2.5rem;
    font-weight: 800;
    margin: 0 0 0.5rem 0;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  }

  .page_subtitle {
    font-size: 1.1rem;
    margin: 0;
    opacity: 0.9;
    font-weight: 400;
  }

  .article_form {
    padding: 2rem 1rem;
  }

  .form_section {
    margin-bottom: 2rem;
  }

  .form_label {
    display: block;
    font-size: 1rem;
    font-weight: 600;
    color: var(--ink-black);
    margin-bottom: 0.75rem;
    letter-spacing: 0.5px;
  }

  .title_input {
    width: 100%;
    padding: 1rem 1.25rem;
    font-size: 1.1rem;
    border: 2px solid #e1e5e9;
    border-radius: 12px;
    background: #fff;
    transition: all 0.3s ease;
    font-family: inherit;
    box-sizing: border-box;
  }

  .title_input:focus {
    outline: none;
    border-color: var(--login-button-purple);
    box-shadow: 0 0 0 3px rgba(100, 77, 255, 0.1);
    transform: translateY(-1px);
  }

  .title_input::placeholder {
    color: #a0a6b1;
  }

  .file_input_wrapper {
    position: relative;
  }

  .file_input {
    position: absolute;
    opacity: 0;
    width: 100%;
    height: 100%;
    cursor: pointer;
  }

  .file_input_display {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem 1.25rem;
    border: 2px dashed #d1d5db;
    border-radius: 12px;
    background: #f9fafb;
    transition: all 0.3s ease;
    cursor: pointer;
  }

  .file_input_display:hover {
    border-color: var(--login-button-purple);
    background: #f3f4f6;
  }

  .upload_icon {
    width: 20px;
    height: 20px;
    color: #6b7280;
  }

  .file_input_text {
    color: #6b7280;
    font-size: 0.95rem;
  }

  .editor_wrapper {
    border: 2px solid #e1e5e9;
    border-radius: 12px;
    overflow: hidden;
    background: #fff;
    transition: border-color 0.3s ease;
  }

  .editor_wrapper:focus-within {
    border-color: var(--login-button-purple);
    box-shadow: 0 0 0 3px rgba(100, 77, 255, 0.1);
  }

  .error_message {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem 1.25rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 12px;
    color: #dc2626;
    font-size: 0.95rem;
    margin-bottom: 1.5rem;
  }

  .error_icon {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
  }

  .form_actions {
    display: flex;
    gap: 1rem;
    justify-content: flex-end;
    margin-top: 2.5rem;
    padding-top: 2rem;
    border-top: 1px solid #e5e7eb;
  }

  .cancel_button,
  .publish_button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.875rem 1.75rem;
    font-size: 1rem;
    font-weight: 600;
    border-radius: 12px;
    border: none;
    cursor: pointer;
    transition: all 0.3s ease;
    font-family: inherit;
  }

  .cancel_button {
    background: #f3f4f6;
    color: #6b7280;
    border: 1px solid #d1d5db;
  }

  .cancel_button:hover:not(:disabled) {
    background: #e5e7eb;
    color: #4b5563;
    transform: translateY(-1px);
  }

  .publish_button {
    background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
    color: white;
    box-shadow: 0 4px 12px rgba(100, 77, 255, 0.3);
  }

  .publish_button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(100, 77, 255, 0.4);
  }

  .publish_button:disabled {
    opacity: 0.7;
    cursor: not-allowed;
    transform: none;
  }

  .publish_icon,
  .loading_icon {
    width: 18px;
    height: 18px;
  }

  .loading_icon {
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

  /* 响应式设计 */
  @media (max-width: 768px) {
    .page_header {
      padding: 2rem 0.5rem 1.5rem;
    }

    .page_title {
      font-size: 2rem;
    }

    .article_form {
      padding: 1rem 0.5rem;
    }

    .form_actions {
      flex-direction: column;
    }

    .cancel_button,
    .publish_button {
      width: 100%;
      justify-content: center;
    }
  }
</style>
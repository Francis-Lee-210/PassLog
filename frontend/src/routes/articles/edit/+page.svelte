<!-- 编辑文章页面：标题输入、头图选择、富文本编辑器、保存与反馈 -->
<script>
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  // 引入富文本编辑器组件，用于编辑正文内容（HTML）
  import TinyEditor from "$lib/components/others/TinyEditor.svelte";
  import TagsFilter from "$lib/components/tags/TagsFilter.svelte";
  // 引入封装的 HTTP 客户端，带授权头与 JSON/上传封装
  import { makeClient } from "$lib/js/http.js";
  // 引入统一的 API 路径配置（articles.update 等）
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  const http = makeClient(); // 创建带授权的 HTTP 客户端实例
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  // 确保URL格式正确，避免重复拼接BASE URL
  function getFullUrl(url) {
    if (!url) return '';
    // 如果已经是完整URL，则直接使用
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    // 否则拼接BASE URL
    return BASE + url;
  }

  const id = $page.url.searchParams.get('id'); // 获取文章ID（从查询参数）

  // 页面状态：标题、正文、头图文件、保存中状态、错误信息、加载状态
  let loading = true;
  let title = "";
  let content = ""; // TinyEditor 双向绑定编辑器内容
  let headerImageFile = null; // 用户选择的新文章头图文件（可选）
  let headerImagePreview = "";
  let existingHeaderImage = ""; // 现有头图URL（完整路径）
  let removeHeaderImage = false; // 新增：移除头图标记
  let saving = false; // 保存按钮禁用与"Saving..."显示依据
  let error = ""; // 错误提示文案
  let loginError = null; // 登录相关错误信息

  // 标签状态
  let allTags = [];
  let selectedTagIds = [];

  async function loadAllTags() {
    try {
      const tags = await http.get(urls.tags.list);
      allTags = Array.isArray(tags) ? tags : [];
    } catch (e) {
      console.error("Failed to load tag list:", e);
    }
  }

  async function loadArticleTags() {
    try {
      const tags = await http.get(urls.articles.getTags(id));
      selectedTagIds = Array.isArray(tags) ? tags.map(t => t.tag_id) : [];
    } catch (e) {
      console.error("Failed to load article tags:", e);
      selectedTagIds = [];
    }
  }

  // 组件挂载时加载现有文章数据
  onMount(async () => {
    try {
      const art = await http.get(urls.articles.detail(id));
      title = art.title || "";
      content = art.content || "";
      existingHeaderImage = art.header_image ? getFullUrl(art.header_image) : "";
      // 加载标签列表与文章已有标签
      await loadAllTags();
      await loadArticleTags();
    } catch (e) {
      console.error("Load article for edit failed:", e);
      error = e.message || "Failed to load article";
    } finally {
      loading = false;
    }
  });

  // 头图选择事件：读取用户选中的图片文件
  function onHeaderSelect(e) {
    const file = e.target.files?.[0];
    if (!file) {
      headerImageFile = null;
      headerImagePreview = "";
      return;
    }
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File size cannot exceed 10MB");
      return;
    }
    headerImageFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => (headerImagePreview = ev.target.result);
    reader.readAsDataURL(file);
  }

  // 移除头图函数
  function removeHeader() {
    removeHeaderImage = true;
    headerImageFile = null;
    headerImagePreview = "";
    existingHeaderImage = "";
  }

  // 提交保存：表单校验 -> 构造 FormData -> 上传 -> 跳转 -> 异常处理
  async function submit() {
    error = "";

    // 验证标题和内容
    if (!title.trim() || !content.trim()) {
      error = "Title and content are required";
      return;
    }

    // 验证头图（必须）
    if (!headerImageFile && !headerImagePreview && !existingHeaderImage) {
      error = "Header image is required";
      return;
    }

    // 验证标签（至少1个，最多3个）
    if (selectedTagIds.length < 1) {
      error = "Please select at least 1 tag";
      return;
    }
    if (selectedTagIds.length > 3) {
      error = "Please select no more than 3 tags";
      return;
    }

    try {
      saving = true; // 进入保存中状态，禁用按钮防止重复提交

      // 如选择了新头图：先上传到统一接口，拿到 { url }
      let headerUrl = "";
      if (headerImageFile) {
        const formImg = new FormData();
        formImg.append("image", headerImageFile);
        const up = await http.upload(urls.upload.image, formImg);
        headerUrl = up.url || "";
      } else if (removeHeaderImage) {
        headerUrl = ""; // 清空头图
      } else if (existingHeaderImage) {
        // 保留已有头图
        headerUrl = existingHeaderImage;
      }

      // 用 JSON 方式更新文章
      await http.put(urls.articles.update(id), {
        title,
        content,
        header_image: headerUrl
      });

      // 更新文章的标签
      if (Array.isArray(selectedTagIds)) {
        await http.post(urls.articles.setTags(id), { tagIds: selectedTagIds });
      }

      goto(`/ArticleDetails?id=${id}`);
    } catch (e) {
      // 异常情况：显示错误提示
      if (e.status === 401) {
        loginError = "Session expired, please login again";
        return;
      }
      console.error("Update failed:", e);
      error = e.message || "Update failed";
    } finally {
      // 无论成功失败都恢复保存中的状态
      saving = false;
    }
  }

  // 新增：正文插入图片
  async function onInsertImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File size cannot exceed 10MB");
      e.target.value = "";
      return;
    }
    try {
      const fd = new FormData();
      fd.append("image", file);
      const up = await http.upload(urls.upload.image, fd);
      const url = up?.url ? `${BASE}${up.url}` : "";
      if (!url) throw new Error("Upload failed");
      content = `${content || ""}<p><img src="${url}" alt="" /></p>`;
      e.target.value = "";
    } catch (e2) {
      if (e2.status === 401) {
        loginError = "Session expired, please login again";
        return;
      }
      alert(e2.message || "Image upload failed");
    }
  }

  // 取消编辑，返回文章详情页
  function cancel() {
    goto(`/ArticleDetails?id=${id}`);
  }
</script>

<!-- 设置页面标题（浏览器标签显示） -->
<svelte:head><title>Edit Article</title></svelte:head>

{#if loading}
  <!-- 加载状态 -->
  <div class="loading_container">
    <div class="loading_spinner"></div>
    <p>Loading article...</p>
  </div>
{:else if loginError}
  <!-- 登录保护提示 -->
  <div class="error-container">
    <div class="error-card">
      <p class="error-message">Please Login To Edit Your Article</p>
    </div>
    <button class="login-button" on:click={() => goto('/')}>Go to Login</button>
  </div>
{:else}
  <div class="page_container">
    <div class="content_wrapper">
      <!-- 页面头部 -->
      <header class="page_header">
        <h1 class="page_title">Edit Article</h1>
        <p class="page_subtitle">Update your article and share it with the world</p>
      </header>

      <!-- 文章编辑表单 -->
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
          <label for="header-image" class="form_label">Header Image (Required) <span class="required_asterisk">*</span></label>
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
                {headerImageFile ? headerImageFile.name : "Choose new header image or keep current"}
              </span>
            </div>
          </div>

          <!-- 头图预览 -->
          {#if headerImagePreview}
            <div class="current_image_preview">
              <img src={headerImagePreview} alt="Preview" />
              <p class="preview_label">Selected header image</p>
              <button type="button" class="remove_header_button" on:click={removeHeader}>Remove Image</button>
            </div>
          {:else if existingHeaderImage}
            <div class="current_image_preview">
              <img src={existingHeaderImage} alt="Current header" />
              <p class="preview_label">Current header image</p>
              <button type="button" class="remove_header_button" on:click={removeHeader}>Remove Image</button>
            </div>
          {/if}
        </div>

        <!-- 插入图片到正文 -->
        <div class="form_section">
          <input
            id="editor-image-input"
            type="file"
            accept="image/*"
            on:change={onInsertImageSelect}
            style="display:none"
          />
          <button
            type="button"
            class="insert_image_button"
            on:click={() => document.getElementById("editor-image-input")?.click()}
          >
            Insert Image into Content
          </button>
        </div>

        <!-- 富文本编辑器区域 -->
        <div class="form_section">
          <label class="form_label">Article Content</label>
          <div class="editor_wrapper">
            <TinyEditor bind:value={content} />
          </div>
        </div>

        <!-- 标签选择 -->
        <div class="form_section tags_section">
          <label class="form_label">Tags (Select 1-3 tags) <span class="required_asterisk">*</span></label>
          <div class="tags_filter_wrapper">
            <TagsFilter tags={allTags} bind:selected={selectedTagIds} compact={true} showAll={false}/>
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
            on:click={cancel}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            class="publish_button"
            on:click={submit}
            disabled={saving}
          >
            {#if saving}
              <svg class="loading_icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M21 12a9 9 0 11-6.219-8.56"></path>
              </svg>
              Saving...
            {:else}
              <svg class="publish_icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
              </svg>
              Save Changes
            {/if}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  @import url('https://fonts.googleapis.com/css2?family=Rock+Salt&display=swap');

  /* 加载状态样式 */
  .loading_container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    gap: 1.5rem;
  }

  .loading_spinner {
    width: 50px;
    height: 50px;
    border: 4px solid var(--accent-blue);
    border-top: 4px solid var(--primary-yellow);
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  .loading_container p {
    font-size: 1.2rem;
    color: var(--ink-black);
    font-weight: 500;
  }

  /* 页面容器 */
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

  /* 页面头部 */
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

  /* 表单样式 */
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

  /* 标题输入框 */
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

  /* 文件上传 */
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

  /* 插入图片按钮 */
  .insert_image_button {
    padding: 0.875rem 1.5rem;
    background: #fff;
    color: var(--ink-black);
    border: 2px solid #e1e5e9;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 600;
    font-size: 1rem;
    transition: all 0.3s ease;
    font-family: inherit;
  }

  .insert_image_button:hover {
    border-color: var(--login-button-purple);
    background: #f9fafb;
    transform: translateY(-1px);
  }

  /* 当前图片预览 */
  .current_image_preview {
    margin-top: 1rem;
    padding: 1rem;
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
  }

  .current_image_preview img {
    max-width: 300px;
    width: 100%;
    height: auto;
    border-radius: 8px;
    display: block;
    margin-bottom: 0.75rem;
  }

  .preview_label {
    margin: 0.5rem 0;
    font-size: 0.9rem;
    color: #6b7280;
    font-weight: 500;
  }

  .remove_header_button {
    padding: 0.5rem 1rem;
    background: #f3f4f6;
    color: #dc2626;
    border: 1px solid #d1d5db;
    border-radius: 12px;
    cursor: pointer;
    font-size: 0.9rem;
    font-weight: 500;
    transition: all 0.3s ease;
    font-family: inherit;
    margin-top: 0.5rem;
  }

  .remove_header_button:hover {
    background: #fef2f2;
    border-color: #fecaca;
    transform: translateY(-1px);
  }

  /* 编辑器包装 */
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

  /* 标签选择区域 */
  .tags_section {
    margin-bottom: 2rem;
  }

  .tags_filter_wrapper {
    padding: 1rem;
    background: #f9fafb;
    border: 2px solid #e1e5e9;
    border-radius: 12px;
  }

  /* 错误消息 */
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

  /* 按钮区域 */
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

  .required_asterisk {
    color: #dc2626;
    font-weight: 700;
  }

  /* Error State / Login Protection */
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

    .current_image_preview img {
      max-width: 100%;
    }
  }
</style>

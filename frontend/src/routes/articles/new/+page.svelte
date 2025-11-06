<!-- 新建文章页面：标题输入、头图选择、富文本编辑器、发布与反馈 -->
<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  // 引入富文本编辑器组件，用于编辑正文内容（HTML）
  import TinyEditor from "$lib/components/others/TinyEditor.svelte";
  // 引入封装的 HTTP 客户端，带授权头与 JSON/上传封装
  import { makeClient } from "$lib/js/http.js";
  // 引入统一的 API 路径配置（articles.create 等）
  import TagsFilter from "$lib/components/tags/TagsFilter.svelte";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  const http = makeClient(); // 创建带授权的 HTTP 客户端实例

  // 页面状态：标题、正文、头图文件、发布中状态、错误信息
  let title = "";
  let content = ""; // TinyEditor 双向绑定编辑器内容
  let headerFile = null; // 用户选择的文章头图文件（可选）
  let headerPreview = ""; // 新增：头图预览
  let creating = false; // 发布按钮禁用与"Publishing..."显示依据
  let error = ""; // 错误提示文案
  let user = null; // 当前用户信息
  let loginError = null; // 登录相关错误信息

  // 新增：草稿箱状态
  let drafts = [];
  let draftsLoading = false;
  let draftsError = "";
  let savingDraft = false;
  let currentDraftId = null; // 当前编辑绑定的草稿ID（首次保存后会赋值）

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

  // 新增：解析本地token得到当前用户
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

  // 新增：将 /uploads 路径转换为完整后端URL
  function buildFullUrl(p) {
    const base = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace(/\/api$/, "");
    if (!p) return "";
    if (p.startsWith("http")) return p;
    return `${base}${p}`;
  }

  // 头图选择事件：读取用户选中的图片文件（带类型/大小校验与预览）
  function onHeaderSelect(e) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      headerFile = null;
      headerPreview = "";
      return;
    }
    if (!file.type.startsWith("image/")) {
      error = "Please select an image file";
      headerFile = null;
      headerPreview = "";
      return;
    }

    headerFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => (headerPreview = ev.target.result);
    reader.readAsDataURL(file);
  }

  // 新增：加载草稿列表
  async function loadDrafts() {
    draftsLoading = true;
    draftsError = "";
    try {
      // 已在onMount中检查登录状态，这里不需要重复检查
      const list = await http.get(urls.drafts.list());
      drafts = Array.isArray(list) ? list : [];
    } catch (e) {
      draftsError = e.message || "Failed to get drafts list";
    } finally {
      draftsLoading = false;
    }
  }

  // 新增：保存为草稿（首次保存走POST，之后更新走PUT）
  async function saveDraft() {
    draftsError = "";
    if (!title.trim() && !content.trim()) {
      draftsError = "Please enter title or content before saving draft";
      return;
    }
    savingDraft = true;
    try {
      // 声明 cover，避免未定义
      let cover = null;

      if (headerFile) {
        const formImg = new FormData();
        formImg.append("image", headerFile);
        const up = await http.upload(urls.upload.image, formImg);
        cover = up?.url || null;
      }

      const payload = { title, content, cover_image: cover };

      if (currentDraftId) {
        await http.put(urls.drafts.update(currentDraftId), payload);
      } else {
        const res = await http.post(urls.drafts.save, payload);
        currentDraftId = res?.articleId || res?.id || res?.article_id || currentDraftId;
      }

      await loadDrafts();
    } catch (e) {
      draftsError = e.message || "Failed to save draft";
    } finally {
      savingDraft = false;
    }
  }

  // 新增：加载某个草稿到编辑器
  async function loadDraft(did) {
    draftsError = "";
    try {
      const d = await http.get(urls.drafts.detail(did));
      title = d?.title || "";
      content = d?.content || "";
      currentDraftId = d?.article_id || d?.id || did;
      // 恢复头图预览（不自动绑定文件，避免和本地选择干扰）
      headerPreview = d?.header_image ? buildFullUrl(d.header_image) : "";
      headerFile = null;
      // 滚动到顶部标题，提示已加载
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      draftsError = e.message || "Failed to load draft";
    }
  }

  // 新增：删除草稿
  async function removeDraft(did) {
    draftsError = "";
    try {
      await http.del(urls.drafts.remove(did));
      if (currentDraftId === did) currentDraftId = null;
      await loadDrafts();
    } catch (e) {
      draftsError = e.message || "Failed to delete draft";
    }
  }

  // 初始化检查用户登录状态并加载数据
  async function init() {
    try {
      // 首先检查用户是否登录
      user = getCurrentUser();
      if (!user) {
        loginError = "Please login first to publish articles";
        return;
      }
      // 用户已登录，加载草稿列表
      await loadDrafts();
      // 加载标签列表
      await loadAllTags();
    } catch (e) {
      console.error("Initialization failed:", e);
    }
  }

  onMount(() => {
    init();
  });

  // 提交发布：表单校验 -> 构造 FormData -> 上传 -> 跳转 -> 异常处理
  async function submit() {
    error = "";

    // 验证标题和内容
    if (!title.trim() || !content.trim()) {
      error = "Title and content are required";
      return;
    }

    // 验证头图（必须）
    if (!headerFile && !headerPreview) {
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
      creating = true;

      // 步骤1：如有头图，先上传到 /api/upload/image，拿到 { url }
      let headerUrl = "";
      if (headerFile) {
        const formImg = new FormData();
        formImg.append("image", headerFile);
        const up = await http.upload(urls.upload.image, formImg);
        headerUrl = up.url || "";
      }

      let newId = null;

      // 步骤2：检查是否编辑现有草稿
      if (currentDraftId) {
        // 发布草稿前更新内容和头图
        if (headerUrl || headerPreview) {
          await http.put(urls.drafts.update(currentDraftId), {
            title,
            content,
            cover_image: headerUrl || headerPreview
          });
        }
        // 发布草稿 (is_draft: 1 -> 0)
        await http.post(urls.drafts.publish(currentDraftId));
        newId = currentDraftId;
      } else {
        // 创建新文章（只传 title/content，is_draft = 0 by default）
        const created = await http.post(urls.articles.create, { title, content });
        newId = created?.article?.id || created?.article?.article_id || created?.id;

        // 如果有头图 URL，立即 PUT 更新 header_image
        if (newId && headerUrl) {
          await http.put(urls.articles.update(newId), { title, content, header_image: headerUrl });
        }
      }

      // 设置标签（创建成功后）
      if (newId && Array.isArray(selectedTagIds) && selectedTagIds.length > 0) {
        await http.post(urls.articles.setTags(newId), { tagIds: selectedTagIds });
      }

      window.location.href = "/articles/my";
    } catch (e) {
      error = e.message || "Create failed";
    } finally {
      creating = false;
    }
  }

  // 新增：正文图片选择并上传，成功后插入到 content
  async function onInsertImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      error = "Please select an image file";
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      error = "File size cannot exceed 10MB";
      e.target.value = "";
      return;
    }
    try {
      const fd = new FormData();
      fd.append("image", file);
      const up = await http.upload(urls.upload.image, fd);
      const url = up?.url ? buildFullUrl(up.url) : "";
      if (!url) throw new Error("Upload failed");
      content = `${content || ""}<p><img src="${url}" alt="" /></p>`;
      e.target.value = "";
    } catch (e2) {
      error = e2.message || "Image upload failed";
      e.target.value = "";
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

    <!-- 登录保护提示 -->
    {#if loginError}
      <div class="error-container">
        <div class="error-card">
          <p class="error-message">Please Login To Write Your Own</p>
        </div>
        <button class="login-button" on:click={() => goto('/')}>Go to Login</button>
      </div>
    {:else}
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
              {headerFile ? headerFile.name : "Choose header image"}
            </span>
          </div>
        </div>

        <!-- 头图预览 -->
        {#if headerPreview}
          <div class="image_preview_container">
            <img src={headerPreview} alt="Header preview" class="header_preview" />
            <button
              type="button"
              class="remove_image_button"
              on:click={() => {
                headerFile = null;
                headerPreview = "";
              }}
            >
              Remove Image
            </button>
          </div>
        {/if}
      </div>

      <!-- 富文本编辑器区域 -->
      <div class="form_section">
        <label class="form_label">Article Content</label>
        <div class="editor_wrapper">
          <TinyEditor bind:value={content} />
        </div>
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

      <!-- 标签选择 -->
      <div class="form_section tags_section">
        <label class="form_label">Tags (Select 1-3 tags) <span class="required_asterisk">*</span></label>
        <div class="tags_filter_wrapper">
          <TagsFilter tags={allTags} bind:selected={selectedTagIds} compact={true} showAll={false} />
        </div>
      </div>

      <!-- 草稿箱 -->
      <div class="drafts_section">
        <div class="drafts_header">
          <h2 class="drafts_title">Drafts</h2>
          <button type="button" class="save_draft_button" on:click={saveDraft} disabled={savingDraft}>
            {savingDraft ? "Saving..." : "Save as Draft"}
          </button>
        </div>

        {#if draftsError}
          <p class="drafts_error">{draftsError}</p>
        {/if}

        {#if draftsLoading}
          <p class="drafts_loading">Loading drafts...</p>
        {/if}

        {#if drafts && drafts.length > 0}
          <ul class="drafts_list">
            {#each drafts as d}
              <li class="draft_item">
                <div class="draft_info">
                  <strong class="draft_title">{d.title || "(No title)"}</strong>
                  <small class="draft_id">Draft ID: {d.article_id || d.id}</small>
                </div>
                <div class="draft_actions">
                  <button type="button" class="draft_load_button" on:click={() => loadDraft(d.article_id || d.id)}>Load</button>
                  <button type="button" class="draft_delete_button" on:click={() => removeDraft(d.article_id || d.id)}>Delete</button>
                </div>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="no_drafts">No drafts available.</p>
        {/if}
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
    {/if}
  </div>
</div>

<style>
  @import url('https://fonts.googleapis.com/css2?family=Rock+Salt&display=swap');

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

  /* 头图预览容器 */
  .image_preview_container {
    margin-top: 1rem;
    padding: 1rem;
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
  }

  .header_preview {
    max-width: 300px;
    width: 100%;
    height: auto;
    border-radius: 8px;
    display: block;
    margin-bottom: 0.75rem;
  }

  .remove_image_button {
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
  }

  .remove_image_button:hover {
    background: #fef2f2;
    border-color: #fecaca;
    transform: translateY(-1px);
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

  /* 草稿箱区域 */
  .drafts_section {
    margin-bottom: 2rem;
    padding: 1.5rem;
    background: #f9fafb;
    border: 2px solid #e1e5e9;
    border-radius: 12px;
  }

  .drafts_header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1rem;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .drafts_title {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--ink-black);
    letter-spacing: 0.5px;
  }

  .save_draft_button {
    padding: 0.5rem 1rem;
    background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
    color: white;
    border: none;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 600;
    font-size: 0.9rem;
    transition: all 0.3s ease;
    font-family: inherit;
    box-shadow: 0 4px 12px rgba(100, 77, 255, 0.2);
  }

  .save_draft_button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(100, 77, 255, 0.3);
  }

  .save_draft_button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }

  .drafts_error {
    color: #dc2626;
    margin: 0.5rem 0;
    font-size: 0.9rem;
  }

  .drafts_loading {
    color: #6b7280;
    margin: 0.5rem 0;
    font-size: 0.9rem;
  }

  .drafts_list {
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 0 0;
  }

  .draft_item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.75rem;
    border-bottom: 1px dashed #e5e7eb;
    background: #fff;
    border-radius: 8px;
    margin-bottom: 0.5rem;
    transition: all 0.3s ease;
  }

  .draft_item:hover {
    background: #fafafa;
    transform: translateX(4px);
  }

  .draft_item:last-child {
    margin-bottom: 0;
  }

  .draft_info {
    flex: 1;
    min-width: 0;
    margin-right: 1rem;
  }

  .draft_title {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--ink-black);
    font-size: 0.95rem;
    font-weight: 600;
    margin-bottom: 0.25rem;
  }

  .draft_id {
    color: #6b7280;
    font-size: 0.85rem;
  }

  .draft_actions {
    display: flex;
    gap: 0.5rem;
  }

  .draft_load_button,
  .draft_delete_button {
    padding: 0.5rem 1rem;
    border: 2px solid;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.85rem;
    font-weight: 600;
    transition: all 0.3s ease;
    font-family: inherit;
  }

  .draft_load_button {
    background: var(--login-button-purple);
    color: white;
    border-color: var(--login-button-purple);
    box-shadow: 0 2px 8px rgba(100, 77, 255, 0.2);
  }

  .draft_load_button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(100, 77, 255, 0.3);
  }

  .draft_delete_button {
    background: #fff;
    color: #dc2626;
    border-color: #d1d5db;
  }

  .draft_delete_button:hover {
    background: #fef2f2;
    border-color: #fecaca;
    transform: translateY(-1px);
  }

  .no_drafts {
    margin: 0.75rem 0;
    color: #6b7280;
    font-size: 0.9rem;
    text-align: center;
    padding: 1rem;
    background: #fff;
    border-radius: 8px;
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

    .header_preview {
      max-width: 100%;
    }

    .draft_item {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.75rem;
    }

    .draft_info {
      margin-right: 0;
      width: 100%;
    }

    .draft_actions {
      width: 100%;
    }

    .draft_load_button,
    .draft_delete_button {
      flex: 1;
    }
  }
</style>

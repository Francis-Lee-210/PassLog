<!-- 新建文章页面：标题输入、头图选择、富文本编辑器、发布与反馈 -->
<script>
  // 引入富文本编辑器组件，用于编辑正文内容（HTML）
  import TinyEditor from "$lib/components/TinyEditor.svelte";
  // 引入登录提示组件
  import LoginPrompt from "$lib/components/LoginPrompt.svelte";
  // 引入封装的 HTTP 客户端，带授权头与 JSON/上传封装
  import { makeClient } from "$lib/js/http.js";
  // 引入统一的 API 路径配置（articles.create 等）
  import TagsFilter from "$lib/components/TagsFilter.svelte";
  import urls from "$lib/js/api-urls.js"; // 已存在的导入保持
  import { PUBLIC_API_BASE_URL } from "$env/static/public"; // 新增：构建图片完整URL
  import { onMount } from "svelte";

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
      error = "请选择图片文件";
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
      draftsError = e.message || "获取草稿列表失败";
    } finally {
      draftsLoading = false;
    }
  }

  // 新增：保存为草稿（首次保存走POST，之后更新走PUT）
  async function saveDraft() {
    draftsError = "";
    if (!title.trim() && !content.trim()) {
      draftsError = "请输入标题或内容再保存草稿";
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
      draftsError = e.message || "保存草稿失败";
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
      draftsError = e.message || "加载草稿失败";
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
      draftsError = e.message || "删除草稿失败";
    }
  }

  // 标签状态
  let allTags = [];
  let selectedTagIds = [];

  async function loadAllTags() {
    try {
      const tags = await http.get(urls.tags.list);
      allTags = Array.isArray(tags) ? tags : [];
    } catch (e) {
      console.error("加载标签列表失败:", e);
    }
  }

  // 初始化检查用户登录状态并加载数据
  async function init() {
    try {
      // 首先检查用户是否登录
      user = getCurrentUser();
      if (!user) {
        loginError = "请先登录后再发布文章";
        return;
      }
      // 用户已登录，加载草稿列表
      await loadDrafts();
      // 加载标签列表
      await loadAllTags();
    } catch (e) {
      console.error("初始化失败:", e);
    }
  }

  onMount(() => {
    init();
  });

  // 提交发布：表单校验 -> 构造 FormData -> 上传 -> 跳转 -> 异常处理
  async function submit() {
    error = "";
    if (!title.trim() || !content.trim()) {
      error = "Title and content are required";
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

      // 步骤2：创建文章（只传 title/content）
      const created = await http.post(urls.articles.create, { title, content });
      const newId = created?.article?.id;

      // 步骤3：如果有头图 URL，立即 PUT 更新 header_image
      if (newId && headerUrl) {
        await http.put(urls.articles.update(newId), { title, content, header_image: headerUrl });
      }

      // 新增：设置标签（创建成功后）
      if (newId && Array.isArray(selectedTagIds)) {
        await http.post(urls.articles.setTags(newId), { tagIds: selectedTagIds });
      }

      window.location.href = "/articles";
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
      error = "请选择图片文件";
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      error = "文件大小不能超过10MB";
      e.target.value = "";
      return;
    }
    try {
      const fd = new FormData();
      fd.append("image", file);
      const up = await http.upload(urls.upload.image, fd);
      const url = up?.url ? buildFullUrl(up.url) : "";
      if (!url) throw new Error("上传失败");
      content = `${content || ""}<p><img src="${url}" alt="" /></p>`;
      e.target.value = "";
    } catch (e2) {
      error = e2.message || "图片上传失败";
      e.target.value = "";
    }
  }
</script>

<!-- 设置页面标题（浏览器标签显示） -->
<svelte:head><title>New Article</title></svelte:head>

<!-- 页面主标题 -->
{#if loginError}
  <LoginPrompt message={loginError} />
{:else}
  <h1>Write Article</h1>

  <!-- 标题输入：与 title 双向绑定，必填 -->
  <input bind:value={title} placeholder="Title" required />

  <!-- 头图选择：隐藏 input + 显式按钮 + 预览 + 移除 -->
  <button type="button" on:click={() => document.getElementById("header-input")?.click()}>
    选择头图
  </button>
  <input
    id="header-input"
    type="file"
    accept="image/*"
    on:change={onHeaderSelect}
    style="display:none"
  />
  {#if headerPreview}
    <img src={headerPreview} alt="头图预览" style="max-width:260px; display:block; margin-top:8px;" />
    <button
      type="button"
      on:click={() => {
        headerFile = null;
        headerPreview = "";
      }}
    >
      移除头图
    </button>
  {/if}

  <!-- 富文本编辑器：与 content 双向绑定 -->
  <TinyEditor bind:value={content} />

  <!-- 新增：插入图片到正文 -->
  <input
    id="editor-image-input"
    type="file"
    accept="image/*"
    on:change={onInsertImageSelect}
    style="display:none"
  />
  <button type="button" on:click={() => document.getElementById("editor-image-input")?.click()}>
    插入图片到正文
  </button>

  <!-- 新增：标签选择（点击选中、再次点击取消；复用 TagsFilter） -->
<section aria-label="选择标签" style="margin: 16px 0; padding: 12px; border: 1px solid #ddd; border-radius: 8px;">
  <h2 style="margin:0; font-size:1.1rem;">选择标签</h2>
  <!-- 仅隐藏“All”，保留其他标签 -->
  <!-- 文章新建页中的标签选择区域 -->
  <TagsFilter tags={allTags} bind:selected={selectedTagIds} compact={true} showAll={false} />
</section>

  <!-- 新增：草稿箱 -->
  <section
    aria-label="草稿箱"
    style="margin: 16px 0; padding: 12px; border: 1px solid #ddd; border-radius: 8px;"
  >
    <div
      style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;"
    >
      <h2 style="margin:0; font-size:1.1rem;">草稿箱</h2>
      <button type="button" on:click={saveDraft} disabled={savingDraft}>
        {savingDraft ? "保存中..." : "保存为草稿"}
      </button>
    </div>

    {#if draftsError}<p style="color:red; margin-top:8px;">{draftsError}</p>{/if}
    {#if draftsLoading}<p style="margin-top:8px;">加载草稿中...</p>{/if}

    {#if drafts && drafts.length > 0}
      <ul style="list-style:none; padding:0; margin:8px 0 0 0;">
        {#each drafts as d}
          <li
            style="display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-bottom:1px dashed #eee;"
          >
            <div style="flex:1; min-width:0;">
              <strong
                style="display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"
              >
                {d.title || "(无标题)"}
              </strong>
              <small style="color:#666;">草稿ID: {d.article_id || d.id}</small>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" on:click={() => loadDraft(d.article_id || d.id)}>加载</button>
              <button type="button" on:click={() => removeDraft(d.article_id || d.id)}>删除</button>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <p style="margin-top:8px; color:#666;">暂无草稿。</p>
    {/if}
  </section>

  <!-- 发布按钮：点击触发 submit；发布中禁用并显示"Publishing..." -->
  <button on:click={submit} disabled={creating}>{creating ? "Publishing..." : "Publish"}</button>
  <!-- 错误提示：当 error 存在时显示红色提示 -->
  {#if error}<p style="color:red">{error}</p>{/if}
{/if}

<style>
  /* 基础样式：表单布局与按钮尺寸 */
  input,
  button {
    display: block;
    margin: 0.5rem 0;
    width: 100%;
    max-width: 600px;
  }
  button {
    padding: 0.5rem;
  }
</style>



<script>
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import TinyEditor from "$lib/components/TinyEditor.svelte";
  import LoginPrompt from "$lib/components/LoginPrompt.svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");
  import TagsFilter from "$lib/components/TagsFilter.svelte";


  // 新增：表单状态
  let loading = true;
  let title = "";
  let content = "";
  let headerImageFile = null;
  let headerImagePreview = "";
  let existingHeaderImage = "";
  let removeHeaderImage = false; // 新增：移除头图标记
  let showLoginPrompt = false; // 控制登录提示组件显示

  const id = $page.params.id;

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

  async function loadArticleTags() {
    try {
      const tags = await http.get(urls.articles.getTags(id));
      selectedTagIds = Array.isArray(tags) ? tags.map(t => t.tag_id) : [];
    } catch (e) {
      console.error("加载文章标签失败:", e);
      selectedTagIds = [];
    }
  }

  onMount(async () => {
    // 新增：加载现有文章并回填表单
    try {
      const art = await http.get(urls.articles.detail(id));
      title = art.title || "";
      content = art.content || "";
      existingHeaderImage = art.header_image ? `${BASE}${art.header_image}` : "";
      // 加载标签列表与文章已有标签
      await loadAllTags();
      await loadArticleTags();
    } catch (e) {
      console.error("Load article for edit failed:", e);
      alert(e.message || "加载失败");
    } finally {
      loading = false;
    }
  });

  function onHeaderImageChange(e) {
    // 新增：本地选择头图并预览
    const file = e.target.files?.[0];
    if (!file) {
      headerImageFile = null;
      headerImagePreview = "";
      return;
    }
    if (!file.type.startsWith("image/")) {
      alert("请选择图片文件");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("文件大小不能超过10MB");
      return;
    }
    headerImageFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => (headerImagePreview = ev.target.result);
    reader.readAsDataURL(file);
  }

  function removeHeader() {
    removeHeaderImage = true;
    headerImageFile = null;
    headerImagePreview = "";
    existingHeaderImage = "";
  }

  async function save() {
    if (!title.trim() || !content.trim()) {
      alert("标题和正文不能为空");
      return;
    }

    try {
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

      // 新增：更新文章的标签
      if (Array.isArray(selectedTagIds)) {
        await http.post(urls.articles.setTags(id), { tagIds: selectedTagIds });
      }

      window.location.href = `/articles/${id}`;
    } catch (e) {
      if (e.status === 401) {
        showLoginPrompt = true;
        return;
      }
      console.error("Update failed:", e);
      alert(e.message || "更新失败");
    }
  }

  // 新增：正文插入图片
  async function onInsertImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("请选择图片文件");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("文件大小不能超过10MB");
      e.target.value = "";
      return;
    }
    try {
      const fd = new FormData();
      fd.append("image", file);
      const up = await http.upload(urls.upload.image, fd);
      const url = up?.url ? `${BASE}${up.url}` : "";
      if (!url) throw new Error("上传失败");
      content = `${content || ""}<p><img src="${url}" alt="" /></p>`;
      e.target.value = "";
    } catch (e2) {
      if (e2.status === 401) {
        showLoginPrompt = true;
        return;
      }
      alert(e2.message || "图片上传失败");
    }
  }

  function cancel() {
    window.location.href = `/articles/${id}`; // 新增：取消返回详情页
  }
</script>

<svelte:head><title>Edit Article</title></svelte:head>

{#if loading}
  <p>Loading…</p>
{:else}
  <h1>Edit Article</h1>

  <label>Title</label>
  <input bind:value={title} required />

  <label>Content</label>
  <TinyEditor bind:value={content} height={450} />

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

  <label>Header Image</label>
  <div style="display:flex; gap:16px; align-items:flex-start;">
    <div>
      <input type="file" accept="image/*" on:change={onHeaderImageChange} />
      {#if headerImagePreview}
        <img
          src={headerImagePreview}
          alt="Preview"
          style="max-width:260px; display:block; margin-top:8px;"
        />
      {/if}
    </div>
    {#if existingHeaderImage && !headerImagePreview}
        <div>
          <img src={existingHeaderImage} alt="Current" style="max-width:260px;" />
          <div style="color:#666; font-size:0.9rem; margin-top:4px;">使用当前头图</div>
          <button type="button" on:click={removeHeader}>移除当前头图</button>
        </div>
      {/if}
  </div>

    <!-- 新增：标签选择（点击选中、再次点击取消；复用 TagsFilter） -->
<section aria-label="选择标签" style="margin: 16px 0; padding: 12px; border: 1px solid #ddd; border-radius: 8px;">
  <h2 style="margin:0; font-size:1.1rem;">选择标签</h2>
  <TagsFilter tags={allTags} bind:selected={selectedTagIds} compact={true} showAll={false}/>
</section>

  <div style="margin-top:16px; display:flex; gap:8px;">
    <button on:click={save}>Save</button>
    <button on:click={cancel}>Cancel</button>
  </div>



  <nav class="page-nav">
    <a href="/articles">← 返回文章列表</a>
    <a href="/">首页</a>
  </nav>
  
  <!-- 登录提示组件：当登录过期时显示 -->
  {#if showLoginPrompt}
    <LoginPrompt message="登录已过期，请重新登录" loginUrl="/login?expired=1" />
  {/if}
{/if}

<style>
  .page-nav {
    margin: 0 0 1rem 0;
  }
  .page-nav a {
    color: #0066cc;
    margin-right: 8px;
    text-decoration: none;
  }
  .page-nav a:hover {
    text-decoration: underline;
  }
</style>

<script>
  import { page } from "$app/stores";
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  import TinyEditor from "$lib/components/TinyEditor.svelte"; // 新增：富文本编辑器

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  // 新增：表单状态
  let loading = true;
  let title = "";
  let content = "";
  let headerImageFile = null;
  let headerImagePreview = "";
  let existingHeaderImage = "";
  let removeHeaderImage = false; // 新增：移除头图标记

  const id = $page.params.id;

  onMount(async () => {
    // 新增：加载现有文章并回填表单
    try {
      const art = await http.get(urls.articles.detail(id));
      title = art.title || "";
      content = art.content || "";
      existingHeaderImage = art.header_image ? `${BASE}${art.header_image}` : "";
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

      window.location.href = `/articles/${id}`;
    } catch (e) {
      if (e.status === 401) {
        alert("登录已过期，请重新登录");
        window.location.href = "/login?expired=1";
        return;
      }
      console.error("Update failed:", e);
      alert(e.message || "更新失败");
    }
  }

  function cancel() {
    window.location.href = `/articles/${id}`; // 新增：取消返回详情页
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
        alert("登录已过期，请重新登录");
        window.location.href = "/login?expired=1";
        return;
      }
      alert(e2.message || "图片上传失败");
    }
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

  <div style="margin-top:16px; display:flex; gap:8px;">
    <button on:click={save}>Save</button>
    <button on:click={cancel}>Cancel</button>
  </div>
  <nav class="page-nav">
    <a href="/articles">← 返回文章列表</a>
    <a href="/">首页</a>
  </nav>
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

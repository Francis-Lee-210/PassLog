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
    if (!file) { headerImageFile = null; headerImagePreview = ""; return; }
    if (!file.type.startsWith("image/")) { alert("请选择图片文件"); return; }
    if (file.size > 10 * 1024 * 1024) { alert("文件大小不能超过10MB"); return; }
    headerImageFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => (headerImagePreview = ev.target.result);
    reader.readAsDataURL(file);
  }

  async function save() {
    // 新增：PUT + multipart 更新文章（支持保留或上传头图）
    if (!title.trim() || !content.trim()) { alert("标题和正文不能为空"); return; }
    const form = new FormData();
    form.append("title", title);
    form.append("content", content);
    if (headerImageFile) {
      form.append("header_image", headerImageFile);
    } else if (existingHeaderImage) {
      // 新增：保留已有头图路径（传相对路径给后端）
      const rel = existingHeaderImage.replace(BASE, "");
      form.append("header_image", rel);
    }
    try {
      const token = localStorage.getItem("token") || "";
      const res = await fetch(urls.articles.update(id), {
        method: "PUT",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.message || `HTTP ${res.status}`);
      window.location.href = `/articles/${id}`; // 新增：保存成功后返回详情页
    } catch (e) {
      console.error("Update failed:", e);
      alert(e.message || "更新失败");
    }
  }

  function cancel() {
    window.location.href = `/articles/${id}`; // 新增：取消返回详情页
  }
</script>

<!-- 新增：富文本编辑器与头图选择/预览 -->
<TinyEditor bind:value={content} height={450} />
<input type="file" accept="image/*" on:change={onHeaderImageChange} />
{#if headerImagePreview}
  <img src={headerImagePreview} alt="Preview" style="max-width:260px; display:block; margin-top:8px;" />
{/if}
{#if existingHeaderImage && !headerImagePreview}
  <img src={existingHeaderImage} alt="Current" style="max-width:260px;" />
{/if}

<button on:click={save}>Save</button>
<button on:click={cancel}>Cancel</button>
<svelte:head><title>Edit Article</title></svelte:head>

{#if loading}
  <p>Loading…</p>
{:else}
  <h1>Edit Article</h1>

  <label>Title</label>
  <input bind:value={title} required />

  <label>Content</label>
  <TinyEditor bind:value={content} height={450} />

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
      </div>
    {/if}
  </div>

  <div style="margin-top:16px; display:flex; gap:8px;">
    <button on:click={save}>Save</button>
    <button on:click={cancel}>Cancel</button>
  </div>
{/if}

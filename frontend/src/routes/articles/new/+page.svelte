<!-- 新建文章页面 -->
<script>
  import TinyEditor from "$lib/components/TinyEditor.svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";

  const http = makeClient();

  let title = "";
  let content = ""; // TinyEditor 双向绑定
  let headerFile = null;
  let creating = false;
  let error = "";

  function onHeaderSelect(e) {
    headerFile = e.target.files?.[0] || null;
  }

  async function submit() {
    error = "";
    if (!title.trim() || !content.trim()) {
      error = "Title and content are required";
      return;
    }

    try {
      creating = true;
      const form = new FormData();
      form.append("title", title.trim());
      form.append("content", content);
      if (headerFile) form.append("header_image", headerFile);

      await http.upload(urls.articles.create, form);
      window.location.href = "/articles";
    } catch (e) {
      error = e.message || "Create failed";
    } finally {
      creating = false;
    }
  }
</script>

<svelte:head><title>New Article</title></svelte:head>

<h1>Write Article</h1>

<input bind:value={title} placeholder="Title" required />
<input type="file" accept="image/*" on:change={onHeaderSelect} />

<TinyEditor bind:value={content} />

<button on:click={submit} disabled={creating}>{creating ? "Publishing..." : "Publish"}</button>
{#if error}<p style="color:red">{error}</p>{/if}

<style>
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

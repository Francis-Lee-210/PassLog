<!-- 新建文章页面 -->
<script>
  import Editor from "@tinymce/tinymce-svelte";
  let title = "";
  let content = "";

  async function submit() {
    await fetch(`${import.meta.env.VITE_API_BASE_URL}/articles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, author_id: 1 }) // 先写死作者
    });
    window.location.href = "/articles";
  }
</script>

<svelte:head><title>New Article</title></svelte:head>

<h1>Write Article</h1>

<input bind:value={title} placeholder="Title" required />

<Editor
  apiKey="YOUR_TINYMCE_API_KEY"
  bind:value={content}
  init={{
    height: 400,
    plugins: "lists",
    toolbar: "bold italic underline | h1 h2 h3 | bullist numlist"
  }}
/>

<button on:click={submit}>Publish</button>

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

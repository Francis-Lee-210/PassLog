<!-- 新建文章页面 -->
<script>
  import TinyEditor from '$lib/components/TinyEditor.svelte';
  import { makeClient } from '$lib/js/http';
  import urls from '$lib/js/api-urls';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';
  const API = PUBLIC_API_BASE_URL || 'http://localhost:3000/api';
  const http = makeClient();
  import Navigation from '$lib/components/Navigation.svelte';
  let title = "";
  let content = "";
  let headerFile = null;
  let creating = false;
  let error = '';

  function onHeaderSelect(e) {
    const file = e.target.files[0];
    if (file) {
      headerFile = file;
    }
  }

  async function submit() {
    try {
      creating = true; // 进入发布中状态，禁用按钮防止重复提交
      const form = new FormData();
      form.append("title", title.trim()); // 标题字段
      form.append("content", content); // 正文字段（HTML）
      if (headerFile) form.append("header_image", headerFile); // 头图（可选）

      // 统一 API：创建文章（含上传），成功后跳转文章列表页
      await http.upload(urls.articles.create, form);
      window.location.href = "/articles";
    } catch (e) {
      // 异常情况：显示错误提示
      error = e.message || "Create failed";
    } finally {
      // 无论成功失败都恢复发布中的状态
      creating = false;
    }
  }
</script>

<svelte:head><title>创建新文章</title></svelte:head>

<Navigation />

<div class="new-article-container">
  <h1 class="page-title">创建新文章</h1>
  
  <div class="form-container">
    <!-- 标题输入：与 title 双向绑定，必填 -->
    <div class="form-group">
      <label for="title">文章标题 *</label>
      <input 
        id="title"
        bind:value={title} 
        placeholder="请输入文章标题"
        required 
        class="title-input"
      />
    </div>
    
    <!-- 头图选择：仅允许图片类型，选择后触发 onHeaderSelect -->
    <div class="form-group">
      <label for="header-image">文章头图（可选）</label>
      <input 
        id="header-image"
        type="file" 
        accept="image/*" 
        on:change={onHeaderSelect} 
        class="file-input"
      />
      {#if headerFile}
        <div class="file-info">
          已选择文件: {headerFile.name}
        </div>
      {/if}
    </div>
    
    <!-- 富文本编辑器：与 content 双向绑定 -->
    <div class="form-group">
      <label>文章内容 *</label>
      <TinyEditor bind:value={content} />
    </div>
    
    <!-- 错误提示：当 error 存在时显示红色提示 -->
    {#if error}
      <div class="error-message">
        {error}
      </div>
    {/if}
    
    <!-- 发布按钮：点击触发 submit；发布中禁用并显示"发布中..." -->
    <button 
      on:click={submit} 
      disabled={creating} 
      class="publish-button"
    >
      {creating ? "发布中..." : "发布文章"}
    </button>
  </div>
</div>

<style>
  .new-article-container {
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
  }
  
  .page-title {
    text-align: center;
    color: #333;
    margin-bottom: 30px;
  }
  
  .form-container {
    background-color: #f9f9f9;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }
  
  .form-group {
    margin-bottom: 20px;
  }
  
  .form-group label {
    display: block;
    margin-bottom: 8px;
    font-weight: bold;
    color: #555;
  }
  
  .title-input {
    width: 100%;
    padding: 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 500;
  }
  
  .title-input:focus {
    outline: none;
    border-color: #4CAF50;
  }
  
  .file-input {
    width: 100%;
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background-color: white;
  }
  
  .file-info {
    margin-top: 8px;
    padding: 8px;
    background-color: #e3f2fd;
    border-radius: 4px;
    font-size: 0.9em;
    color: #1976d2;
  }
  
  .error-message {
    margin-bottom: 20px;
    padding: 10px;
    background-color: #ffebee;
    color: #d32f2f;
    border-radius: 4px;
    text-align: center;
  }
  
  .publish-button {
    width: 100%;
    padding: 12px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.3s;
  }
  
  .publish-button:hover:not(:disabled) {
    background-color: #45a049;
  }
  
  .publish-button:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
</style>

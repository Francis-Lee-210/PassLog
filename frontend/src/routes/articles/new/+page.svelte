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
  let creating = false; // 发布按钮禁用与“Publishing...”显示依据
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

<!-- 设置页面标题（浏览器标签显示） -->
<svelte:head><title>New Article</title></svelte:head>

<!-- 页面主标题 -->
<h1>Write Article</h1>

<!-- 标题输入：与 title 双向绑定，必填 -->
<input bind:value={title} placeholder="Title" required />
<!-- 头图选择：仅允许图片类型，选择后触发 onHeaderSelect -->
<input type="file" accept="image/*" on:change={onHeaderSelect} />

<!-- 富文本编辑器：与 content 双向绑定 -->
<TinyEditor bind:value={content} />

<!-- 发布按钮：点击触发 submit；发布中禁用并显示“Publishing...” -->
<button on:click={submit} disabled={creating}>{creating ? "Publishing..." : "Publish"}</button>
<!-- 错误提示：当 error 存在时显示红色提示 -->
{#if error}<p style="color:red">{error}</p>{/if}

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

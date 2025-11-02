<!-- src/lib/components/TinyEditor.svelte -->
<script>
  import { onMount } from "svelte";
  import Editor from "@tinymce/tinymce-svelte";
  import { PUBLIC_TINYMCE_API_KEY, PUBLIC_API_BASE_URL } from "$env/static/public"; // 新增：读取后端基础URL

  export let value = "";
  export let height = 400;

  // 新增：默认使用 no-api-key（开发模式）避免禁用
  const TINYMCE_KEY = PUBLIC_TINYMCE_API_KEY || "no-api-key";
  // 新增：构建图片完整URL所需的基础地址（去掉 /api）
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  let content = value;
  $: value = content;
</script>

<!-- 不要在标签属性中使用 HTML 注释 -->
<Editor
  apiKey={TINYMCE_KEY}
  bind:value={value}
  init={{
    height,
    menubar: false,
    branding: false,
    plugins: "lists link image",
    toolbar: "undo redo | bold italic underline | h2 h3 | bullist numlist | link image",
    block_formats: "Heading 2=h2;Heading 3=h3;Paragraph=p",
    extended_valid_elements:
      "img[src|alt|width|height|class],h2,h3,p,br,strong,em,u,ul,ol,li,a[href|target]",
    paste_data_images: false,
    images_file_types: "jpeg,jpg,png,gif,webp",
    images_upload_url: "/api/upload/image",
    images_upload_handler: (blobInfo, success, failure) => {
      const formData = new FormData();
      formData.append("image", blobInfo.blob(), blobInfo.filename());
      const token = localStorage.getItem("token") || "";
      fetch("/api/upload/image", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      })
        .then((r) => r.json())
        .then((d) => {
          // 新增：将相对路径转换为完整URL，确保编辑器与详情页均可显示
          if (d && d.url) success(`${BASE}${d.url}`);
          else failure("上传失败：响应缺少url");
        })
        .catch(() => failure("上传失败"));
    }
  }}
/>

<!-- Tiny 的API建议放到环境变量 PUBLIC_TINYMCE_API_KEY -->

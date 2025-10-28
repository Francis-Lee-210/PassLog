<!-- src/lib/components/TinyEditor.svelte -->
<script>
  import { onMount } from "svelte";
  import Editor from "@tinymce/tinymce-svelte";
  import { PUBLIC_TINYMCE_API_KEY } from "$env/static/public";

  export let value = "";
  export let height = 400;

  // 从环境变量读取 TinyMCE API key，默认使用 no-api-key（开发模式）
  const TINYMCE_KEY = PUBLIC_TINYMCE_API_KEY || "no-api-key";

  let content = value;
  $: value = content;
</script>

<Editor
  apiKey={TINYMCE_KEY}
  bind:value={content}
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
      // 修复：必须把 FormData 作为 body 发送，且用 token 键名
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
          if (d && d.url) success(d.url);
          else failure("上传失败：响应缺少url");
        })
        .catch(() => failure("上传失败"));
    }
  }}
/>

<!-- Tiny 的API建议放到环境变量 PUBLIC_TINYMCE_API_KEY -->

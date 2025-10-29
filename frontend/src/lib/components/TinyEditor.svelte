<!-- lib/components/TinyEditor.svelte -->
<script>
  import Editor from '@tinymce/tinymce-svelte';

  export let value = "";
  export let height = 400;

  // 直接使用默认的开发模式密钥，避免环境变量依赖
  const TINYMCE_KEY = "no-api-key";

  // 让父组件能通过 bind:value 拿到实时内容
  let content = value;
  $: value = content;
</script>

<!-- 不要在标签属性中使用 HTML 注释 -->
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
      const formData = new FormData();
      formData.append("image", blobInfo.blob(), blobInfo.filename());
      const token = localStorage.getItem("jwt") || ""; // 使用jwt键名保持一致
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

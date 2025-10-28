<!-- src/lib/components/TinyEditor.svelte -->
<!-- 可以支持文章当中多图插入 -->
<script>
  import { onMount } from "svelte";
  import Editor from "@tinymce/tinymce-svelte";

  export let value = "";
  export let height = 400;

  let content = value;
  $: value = content;
</script>

<Editor
  apiKey="qag812x3v9m1la8j4k16t4yh9x5sa5xxxxx"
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
      fetch("/api/upload/image", {
        method: "POST",
        headers: { Authorization: "Bearer " + localStorage.getItem("token") }
      })
        .then((r) => r.json())
        .then((d) => success(d.url))
        .catch(() => failure("上传失败"));
    }
  }}
/>

<!-- Tiny 的API是c7sbw8cguii93n2e1bb1sfwcbi2qye4cr5h6zrs551pefp6l -->

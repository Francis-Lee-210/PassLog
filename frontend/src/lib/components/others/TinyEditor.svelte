<!-- src/lib/components/TinyEditor.svelte -->
<script>
  import Editor from "@tinymce/tinymce-svelte";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  export let value = "";
  export let height = 400;

  const TINYMCE_API_KEY = "p562o07zo7stglighu39wxi7s1kuka8gkrbvuyoa8yochbri";
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");
</script>

<!-- TinyMCE Editor with Lists Plugin -->
<Editor
  apiKey={TINYMCE_API_KEY}
  bind:value={value}
  conf={{
    height,
    menubar: true,
    statusbar: true,
    resize:true,
    plugins: "lists link image",
    toolbar: "undo redo | styles | bold italic underline strikethrough superscript subscript removeformat | alignleft aligncenter alignright | bullist numlist | outdent indent | link image",
    paste_data_images: false,
    images_file_types: "jpeg,jpg,png,gif,webp",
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
          if (d && d.url) success(`${BASE}${d.url}`);
          else failure("Upload failed: response is missing the url field.");
        })
        .catch(() => failure("Upload failed"));
    }
  }}
/>


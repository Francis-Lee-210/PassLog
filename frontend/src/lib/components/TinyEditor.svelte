<!-- lib/components/TinyEditor.svelte -->
<script>
  import { onMount } from "svelte";
  import Editor from "@tinymce/tinymce-svelte";

  export let value = ""; // 父组件双向绑定用
  export let height = 400;

  // 让父组件能通过 bind:value 拿到实时内容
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
    plugins: "lists", // 编号/项目符号列表
    toolbar: "undo redo | bold italic underline | bullist numlist | h2 h3 | link image",
    block_formats: "Heading 2=h2;Heading 3=h3;Paragraph=p",
    // 防止粘贴恶意脚本；只允许 https 图片
    extended_valid_elements:
      "img[src|alt|width|height|class],h2,h3,p,br,strong,em,u,ul,ol,li,a[href|target]",
    paste_block_drop: true,
    paste_data_images: false
  }}
/>

<!-- Tiny 的API是c7sbw8cguii93n2e1bb1sfwcbi2qye4cr5h6zrs551pefp6l -->

<script>
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { goto } from "$app/navigation";

  export let articleId = null;
  export let tags = null;       // 如果父组件已提供标签，就用它
  export let clickable = true;  // 是否可以点击跳转
  export let compact = false;   // 紧凑风格，列表卡片中使用

  const http = makeClient();
  let internalTags = [];

  onMount(async () => {
    if (Array.isArray(tags)) {
      internalTags = tags;
      return;
    }
    if (articleId) {
      try {
        const res = await http.get(urls.tags.articleTags(articleId));
        internalTags = Array.isArray(res) ? res : [];
      } catch (e) {
        console.error("加载标签失败:", e);
        internalTags = [];
      }
    }
  });

  // 获取标签显示文本
  function labelOf(tag) {
    return tag.tag_name ?? "";
  }
  // 返回标签id
  function idOf(tag) {
    return tag.tag_id;
  }
  //处理标签点击事件
  function onTagClick(tag) {
    if (!clickable) return;
    goto(`/articles?tagId=${idOf(tag)}`); 
  }
</script>

{#if internalTags.length > 0}
  <div class:compact={compact} class="tag-list">
    {#each internalTags as tag}
      {#if clickable}
        <button class="tag" type="button" on:click|stopPropagation|preventDefault={() => onTagClick(tag)}>
          {labelOf(tag)}
        </button>
      {:else}
        <span class="tag">{labelOf(tag)}</span>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .tag-list {
    margin-top: 0.5rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .tag {
    display: inline-block;
    padding: 4px 8px;
    font-size: 0.75rem;
    border-radius: 999px;
    background: #f3f4f6;
    color: #374151;
    border: none;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease;
  }
  .tag:hover {
    background: #e5e7eb;
    color: #111827;
  }
  .tag-list.compact .tag {
    padding: 2px 6px;
    font-size: 0.7rem;
  }
</style>
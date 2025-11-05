<script>
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { goto } from "$app/navigation";

  export let articleId = null;
  export let tags = null;       // 如果父组件已提供标签，就用它
  export let clickable = true;  // 是否可以点击跳转
  export let compact = false;   // 紧凑风格，列表卡片中使用
  export let onClickCallback = null; // 可选的点击回调函数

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

    // 如果提供了回调函数，使用回调
    if (onClickCallback) {
      onClickCallback(tag);
    } else {
      // 否则使用默认的导航行为
      goto(`/ViewAllArticles?tagId=${idOf(tag)}`);
    }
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
    gap: 0.6rem;
  }
  .tag {
    display: inline-flex;
    align-items: center;
    padding: 0.45em 0.9em;
    font-size: 0.9rem;
    font-weight: 600;
    border-radius: 0.4em;
    background: var(--primary-yellow, #ffd900);
    color: var(--ink-black, #212121);
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    white-space: nowrap;
    box-shadow: 0.2em 0.2em 0 var(--ink-black, #212121);
    letter-spacing: 0.02em;
  }
  .tag:hover {
    transform: translateY(-0.15em) translateX(-0.1em);
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
  }
  .tag:active {
    transform: translateY(0.1em) translateX(0.05em);
    box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
  }
  .tag-list.compact .tag {
    padding: 0.35em 0.7em;
    font-size: 0.8rem;
    font-weight: 600;
    border-radius: 0.35em;
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
  }
  .tag-list.compact .tag:hover {
    transform: translateY(-0.1em) translateX(-0.08em);
    box-shadow: 0.25em 0.25em 0 var(--ink-black, #212121);
  }
  .tag-list.compact .tag:active {
    transform: translateY(0.05em) translateX(0.03em);
    box-shadow: 0.1em 0.1em 0 var(--ink-black, #212121);
  }
</style>
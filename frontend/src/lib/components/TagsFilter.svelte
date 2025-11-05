<script>
  import { createEventDispatcher, onMount } from 'svelte';

  export let tags = [];       // 来自后端的标签列表 [{ tag_id, tag_name }, ...]
  export let selected = [];   // 当前选中的标签ID数组
  export let compact = false; // 可选：紧凑样式
  export let showAll = true;  // 新增：是否显示“全部”标签，默认显示

  const dispatch = createEventDispatcher();
  let container;

  function selectAll() {
    selected = [];                 // 关键：直接更新 prop，支持 bind:selected
    dispatch('change', { selected });
  }

  function toggle(id) {
    const next = selected.includes(id)
      ? selected.filter((x) => x !== id)
      : [...selected, id];
    selected = next;               // 关键：直接更新 prop，支持 bind:selected
    dispatch('change', { selected });
  }

  const SCROLL_STEP = 240;
  function scrollLeft() {
    if (container) container.scrollBy({ left: -SCROLL_STEP, behavior: 'smooth' });
  }
  function scrollRight() {
    if (container) container.scrollBy({ left: SCROLL_STEP, behavior: 'smooth' });
  }
</script>

<div class="filter-wrapper" class:compact={compact}>
  <button type="button" class="scroll-btn left" on:click={scrollLeft} aria-label="Scroll left">‹</button>
  <div class="scroll-container" bind:this={container}>
    {#if showAll}
      <!-- 默认“全部”标签 -->
      <button
        type="button"
        class="chip all"
        class:selected={selected.length === 0}
        on:click={selectAll}
      >
        All
      </button>
    {/if}
    <!-- 动态标签 -->
    {#each tags as tag}
      <button
        type="button"
        class="chip"
        class:selected={selected.includes(tag.tag_id)}
        on:click={() => toggle(tag.tag_id)}
      >
        {tag.tag_name}
      </button>
    {/each}
  </div>
  <button type="button" class="scroll-btn right" on:click={scrollRight} aria-label="Scroll right">›</button>
</div>

<style>
  .filter-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 1rem 0;
  }
  .scroll-btn {
    flex: 0 0 auto;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: none;
    background: #e5e7eb;
    color: #111827;
    cursor: pointer;
  }
  .scroll-btn:hover {
    background: #d1d5db;
  }
  .scroll-container {
    flex: 1 1 auto;
    overflow: hidden;       /* 单行且溢出隐藏 */
    white-space: nowrap;    /* 强制单行 */
  }
  .chip {
    display: inline-block;
    margin-right: 8px;
    padding: 6px 12px;
    font-size: 0.85rem;
    border-radius: 999px;
    border: none;
    background: #f3f4f6;
    color: #374151;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease;
  }
  .chip:hover {
    background: #e5e7eb;
    color: #111827;
  }
  .chip.selected {
    background: #2563eb;
    color: #fff;
  }
  .chip.all {
    margin-left: 4px;
  }
  .filter-wrapper.compact .chip {
    padding: 4px 10px;
    font-size: 0.8rem;
  }
</style>
<script>
  import { createEventDispatcher, tick } from 'svelte';

  export let tags = [];       // 来自后端的标签列表 [{ tag_id, tag_name }, ...]
  export let selected = [];   // 当前选中的标签ID数组
  export let compact = false; // 可选：紧凑样式
  export let showAll = true;  // 新增：是否显示"全部"标签，默认显示

  const dispatch = createEventDispatcher();
  let container;
  let chipElements = {}; // 存储每个tag的DOM元素引用

  function selectAll() {
    selected = [];                 // 关键：直接更新 prop，支持 bind:selected
    dispatch('change', { selected });
  }

  function toggle(id) {
    // 如果已选中该标签，则取消选中
    if (selected.includes(id)) {
      selected = selected.filter((x) => x !== id);
      dispatch('change', { selected });
      return;
    }

    // 如果未选中且未达到最大数量（3个），则添加
    // 注意：只在不显示"全部"标签时才限制数量
    if (!showAll && selected.length >= 3) {
      // 已达到最大选择数量，不添加
      return;
    }

    selected = [...selected, id];
    dispatch('change', { selected });
  }

  const SCROLL_STEP = 240;
  function scrollLeft() {
    if (container) container.scrollBy({ left: -SCROLL_STEP, behavior: 'smooth' });
  }
  function scrollRight() {
    if (container) container.scrollBy({ left: SCROLL_STEP, behavior: 'smooth' });
  }

  // 暴露的方法：滚动到选中的tag
  export async function scrollToSelectedTag() {
    await tick(); // 确保DOM已更新
    if (!container || selected.length === 0) return;

    const tagId = selected[0]; // 获取第一个选中的tag
    const chipElement = chipElements[tagId];

    if (chipElement) {
      // 计算chip相对于容器的位置
      const containerRect = container.getBoundingClientRect();
      const chipRect = chipElement.getBoundingClientRect();

      // 计算需要滚动的距离，使chip居中显示
      const scrollLeft = chipElement.offsetLeft - (container.clientWidth / 2) + (chipElement.clientWidth / 2);

      container.scrollTo({
        left: scrollLeft,
        behavior: 'smooth'
      });
    }
  }

  // 监听selected变化，自动滚动到选中的tag
  $: if (selected.length > 0 && container) {
    scrollToSelectedTag();
  }
</script>

<div class="filter-wrapper" class:compact={compact}>
  <button type="button" class="scroll-btn left" on:click={scrollLeft} aria-label="Scroll left">‹</button>
  <div class="scroll-container" bind:this={container}>
    {#if showAll}
      <!-- 默认"全部"标签 -->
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
        bind:this={chipElements[tag.tag_id]}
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
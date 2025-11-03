<!-- 收藏 -->
<script>
  import { onMount } from "svelte";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  export let articleId;

  const http = makeClient();

  let favorited = false;
  let busy = false;
  let showLoginConfirm = false;

  async function load() {
    try {
      const data = await http.get(urls.favorites.status(articleId));
      favorited = !!data.favorited;
    } catch {
      // 未登录或接口不可用时，保持默认 false
      favorited = false;
    }
  }

  async function toggle() {
    const token = localStorage.getItem("token");
    if (!token) {
      showLoginConfirm = true;
      return;
    }
    if (busy) return;
    busy = true;
    try {
      if (favorited) {
        await http.del(urls.favorites.remove(articleId));
        favorited = false;
      } else {
        await http.post(urls.favorites.add(articleId), {});
        favorited = true;
      }
    } catch (e) {
      alert(e.message || e.error || "操作失败");
    } finally {
      busy = false;
    }
  }

  function handleLoginConfirm() {
    window.location.href = "/login";
  }
  function handleLoginCancel() {}

  onMount(load);
</script>

<button on:click={toggle} class:favorited disabled={busy} title={favorited ? "取消收藏" : "收藏"}>
  {favorited ? "⭐ 已收藏" : "☆ 收藏"}
</button>

<!-- 绑定 isOpen，确保未登录时弹窗能显示 -->
<ConfirmDialog
    bind:isOpen={showLoginConfirm}
    title="需要登录"
    message="请先登录后再收藏，是否前往登录页面？"
    confirmText="去登录"
    cancelText="取消"
    on:confirm={handleLoginConfirm}
    on:cancel={handleLoginCancel}
/>

<style>
  button {
    background: #fff;
    padding: 0.3rem 0.6rem;
    border-radius: 4px;
    cursor: pointer;
  }
  button.favorited {
    background: #fff7d6;
    border-color: #f5c451;
  }
</style>
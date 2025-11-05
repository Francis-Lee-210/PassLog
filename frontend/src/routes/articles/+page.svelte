<script>
  import { onMount } from "svelte";
  import { goto, afterNavigate } from "$app/navigation";
  import { makeClient } from "$lib/js/http.js";
  import urls from "$lib/js/api-urls.js";
  import { PUBLIC_API_BASE_URL } from "$env/static/public"; // 新增：环境变量API基地址
  import LoginPrompt from "$lib/components/LoginPrompt.svelte";
  import ArticleCard from "$lib/components/ArticleCard.svelte";
  import { page } from "$app/stores"; // 新增：读取URL查询参数
  import TagsFilter from "$lib/components/TagsFilter.svelte";

  const http = makeClient();

  let articles = [];
  let loading = true;
  let search = "";
  let sortBy = "date";
  let myOnly = false;  // 新增：只看我的开关
  let user = null;     // 新增：当前用户信息
  let showLoginPrompt = false; // 控制登录提示组件显示

  // 新增：解析本地token得到当前用户（用于前端本地过滤）
  function getCurrentUser() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload; // { id, username, isAdmin }
    } catch {
      return null;
    }
  }

  // 新增：标签列表与名称->ID映射
  let allTags = [];
  let tagNameToId = new Map();  // 通过标签名找到tag_id
  const normalizeName = (name) => String(name || '').trim().toLowerCase(); //标签去掉首位空格并转为全小写

  //加载标签列表
  async function loadTags() {
    try {
      const list = await http.get(urls.tags.list);
      allTags = Array.isArray(list) ? list : [];
      tagNameToId = new Map(allTags.map(t => [normalizeName(t.tag_name), t.tag_id]));
    } catch (e) {
      console.error('Load tags failed:', e);
      allTags = [];
      tagNameToId = new Map();
    }
  }


  let selectedTagIds = []; // 新增：当前选中的标签ID列表
  let hasInitialized = false; // 新增：避免首屏重复加载

  // 新增：从 URL 解析 tagIds/tagId
  function getTagIdsFromUrl() {
    const sp = $page.url.searchParams;
    const tagIdsParam = sp.get("tagIds");
    if (tagIdsParam) {
      return tagIdsParam
        .split(",")
        .map((x) => parseInt(x))
        .filter((id) => !isNaN(id));
    }
    const one = sp.get("tagId");
    const id = one ? parseInt(one) : NaN;
    return !isNaN(id) ? [id] : [];
  }

  // 新增：同步 TagFilter 选中状态
  function syncSelectedFromUrl() {
    selectedTagIds = getTagIdsFromUrl();
  }

  async function loadArticles() {
    loading = true;
    try {
      // 新增：优先使用组件选中的多标签进行过滤；为空时回退到URL参数或不筛选
      const fromComponent = selectedTagIds && selectedTagIds.length > 0 ? selectedTagIds : [];

      // 兼容：如存在 URL 中的 tagIds/tagId，作为回退（非必需，可保留）
      let fromUrl = [];
      if (fromComponent.length === 0) {
        const tagIdsParam = $page.url.searchParams.get("tagIds");
        if (tagIdsParam) {
          fromUrl = tagIdsParam
            .split(",")
            .map((x) => parseInt(x))
            .filter((id) => !isNaN(id));
        } else {
          const tagIdParam = $page.url.searchParams.get("tagId");
          const one = tagIdParam ? parseInt(tagIdParam) : null;
          if (one && !isNaN(one)) fromUrl = [one];
        }
      }

      const useTagIds = fromComponent.length > 0 ? fromComponent : fromUrl;

      let data;
      if (useTagIds.length > 0) {
        // 多标签筛选：在过滤的范围内继续按搜索关键字 q 和 sortBy 排序
        data = await http.get(
          urls.tags.searchArticles({ q: search, tagIds: useTagIds, sortBy, limit: 100, offset: 0 })
        );
      } else {
        // 无标签筛选：使用原有文章列表接口
        const listUrl = urls.articles.list({ q: search, sortBy, my: myOnly });
        data = await http.get(listUrl);
      }

      let items = Array.isArray(data) ? data : [];

      // 新增：前端本地过滤"只看我的"（后端不改也能用）
      if (myOnly) {
        if (!user) {
          showLoginPrompt = true;
          myOnly = false;
        } else {
          const uid = user.id;
          const uname = user.username;
          items = items.filter((a) => (uid ? a.user_id === uid : (uname ? a.username === uname : false)));
        }
      }

      // 可用于渲染时：plainExcerpt = stripTags(art.content).slice(0,200)+'...'
      articles = items;
    } catch (err) {
      console.error("Load articles failed:", err);
      articles = [];
    } finally {
      loading = false; // 新增：确保loading复位
    }
  }

  onMount(async () => {
    user = getCurrentUser();
    await loadTags();     // 先加载标签供过滤组件使用
    // 新增：首屏同步 TagFilter 选中状态
    syncSelectedFromUrl();
    if (!hasInitialized) {
      hasInitialized = true;
      await loadArticles(); // 首次加载一次
    }
  });

  // 新增：当路由（含查询参数）变化时自动刷新文章列表，并同步 TagFilter 状态
  afterNavigate(() => {
    if (hasInitialized) {
      syncSelectedFromUrl();
      loadArticles(); // 仅在初始化后响应导航变化
    }
  });

  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  function handleSearch() {
    loadArticles();
  }

  function handleSort() {
    loadArticles();
  }

  // 新增：从HTML提取纯文本摘要，避免显示残缺标签
  function plainExcerpt(html = "", max = 200) {
    try {
      // Create a temporary div element to decode HTML entities
      const div = document.createElement('div');
      div.innerHTML = String(html);
      // Get text content which will have entities decoded and tags removed
      const text = (div.textContent || div.innerText || '')
        .replace(/\s+/g, ' ')
        .trim();
      return text.length > max ? text.slice(0, max) + '...' : text;
    } catch {
      return '';
    }
  }
</script>

<svelte:head><title>Articles</title></svelte:head>

<h1>All Articles</h1>
<TagsFilter
  tags={allTags}
  bind:selected={selectedTagIds}
  on:change={() => {
    // 新增：更新 URL，使 TagFilter 的选择具备深链接
    const qs = selectedTagIds.length > 0 ? `?tagIds=${selectedTagIds.join(",")}` : "";
    goto(`/articles${qs}`);
  }}
/>

<div class="controls">
  <input type="text" bind:value={search} placeholder="Search articles..." />
  <button on:click={handleSearch}>Search</button>

  <select bind:value={sortBy} on:change={handleSort}>
    <option value="date">Sort by Date</option>
    <option value="title">Sort by Title</option>
    <option value="username">Sort by Author</option>
    <option value="likes">Sort by Likes</option>
  </select>

  <!-- 新增：只看我的复选框 -->
  <label style="display:flex;align-items:center;gap:6px;">
    <input type="checkbox" bind:checked={myOnly} on:change={loadArticles} />
    My Articles Only
  </label>

  <button on:click={() => goto("/articles/new")}>New Article</button>
</div>

{#if loading}
  <p>Loading articles...</p>
{:else if articles.length === 0}
  <p>No articles found.</p>
{:else}
  <div class="article-list">
    {#each articles as art}
      <!-- 使用与用户资料页面相同的结构和容器 -->
      <ArticleCard article={{ 
        id: art.article_id, 
        title: art.title, 
        content: art.content, 
        created_at: art.created_at,
        likes_count: art.likes_count || art.likes || 0,
        comments_count: art.comments_count || art.comments || 0,
        favorites_count: art.favorites_count || art.favorites || 0,
        username: art.username,
        user_id: art.user_id,
        avatar_url: art.profile_pic_url
      }} />
    {/each}
  </div>
{/if}

<!-- 登录提示组件：当需要登录时显示 -->
{#if showLoginPrompt}
  <LoginPrompt message="Please login first to use 'My Articles Only' filter" />
{/if}

<style>
  .controls {
    margin-bottom: 2rem;
    display: flex;
    gap: 1rem;
    align-items: center;
  }

  /* 与用户资料页面相同的文章列表容器样式 */
  .article-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  /* 样式已由ArticleCard组件处理 */
</style>

<script>
  import { PUBLIC_IMAGES_URL } from "$env/static/public";
  import Navigation from "$lib/components/Navigation.svelte";
  import { goto } from "$app/navigation";
  export let data;
</script>

<svelte:head>
  <title>Home</title>
</svelte:head>

<Navigation />

<h1>Home page</h1>
<p>This is the homepage.</p>

<!-- 用户信息区域 -->
<div style="margin: 20px 0; padding: 15px; background-color: #f5f5f5; border-radius: 8px;">
  {#if data.user}
    <h2>欢迎回来，{data.user.username}！</h2>
    <p>用户ID: {data.user.id || data.user.user_id}</p>
    {#if data.user.real_name}
      <p>真实姓名: {data.user.real_name}</p>
    {/if}
    {#if data.user.birthday}
      <p>出生日期: {data.user.birthday}</p>
    {/if}
    {#if data.user.bio}
      <p>个人简介: {data.user.bio}</p>
    {/if}
    <p>登录状态: 已登录 ✓</p>
  {:else}
    <h2>您尚未登录</h2>
    <p>请先登录以查看个人信息</p>
    <button on:click={() => goto('/login')}>去登录</button>
    <span> 或者 </span>
    <button on:click={() => goto('/register')}>去注册</button>
  {/if}
</div>



<!-- article区域 -->
<h1 class="text-2xl font-bold mb-4">Articles</h1>

<ul>
  {#each data.articles as article}
    <li class="mb-4">
      <a href={`/articles/${article.article_id}`} class="text-blue-600 hover:underline">
        {article.title}
      </a>
      <p class="text-gray-500 text-sm">{article.content}</p>
    </li>
  {/each}
</ul>
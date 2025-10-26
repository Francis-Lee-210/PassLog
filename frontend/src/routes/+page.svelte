<script>
  import { PUBLIC_IMAGES_URL } from "$env/static/public";
  export let data;
</script>

<svelte:head>
  <title>Home</title>
</svelte:head>

<p>This is the homepage.</p>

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
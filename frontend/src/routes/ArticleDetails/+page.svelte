<script>
    import { page } from '$app/stores';
    import ArticleDetailPage from "$lib/components/blogPages/ArticleDetailPage.svelte";

    // 从查询参数获取文章ID
    $: articleId = $page.url.searchParams.get('id');
</script>

<!-- 使用 key 块确保组件在 ID 变化时重新加载 -->
{#key articleId}
    <ArticleDetailPage />
{/key}

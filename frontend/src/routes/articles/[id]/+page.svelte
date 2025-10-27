<script>
  import CommentSection from "$lib/components/CommentSection.svelte";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";
  export let data;
  let { article, comments } = data;

// 局部刷新：重新获取当前文章的评论列表并更新到 comments
  async function refreshComments() {
    try {
      const res = await fetch(`${PUBLIC_API_BASE_URL}/comments/${article.article_id}`, { credentials: "include" });
      if (res.ok) {
        comments = await res.json();
      } else {
        console.error("Failed to refresh comments:", res.status);
      }
    } catch (e) {
      console.error("Error refreshing comments:", e);
    }
  }

</script>

<article>
  <h1 class="text-2xl font-bold">{article.title}</h1>
  <p class="text-gray-600 mb-4">by {article.author_name}</p>
  <div class="mb-6">{article.content}</div>
</article>

<hr />

<!-- /**
 * 组件：CommentSection
 * - 功能：展示文章的评论列表，并提供发表、删除、点赞等操作。
 * - 参数：
 *   - articleId: 文章 ID，用于标识当前评论所属的文章。
 *   - comments: 评论列表，包含当前文章的所有评论数据。
 * - 事件：
 *   - refresh: 评论操作（发表、删除、点赞）成功后触发，用于刷新评论列表。
 * 
 * - 事件监听：on:refresh={() => location.reload()}
 * - 含义：监听 CommentSection 组件内部抛出的 refresh 事件（例如成功发表、删除、点赞后触发），当前页面收到事件后执行整页刷新 location.reload() 来重新获取最新评论列表，这是我们简洁、直接的“刷新策略”。
 * - 说明：后续可以把这个策略升级为“局部刷新”（只更新 comments 的状态），体验更好，但目前为了快速实现，采用整页刷新更简单稳定
 */ -->

<CommentSection articleId={article.article_id} {comments} on:refresh={refreshComments} />


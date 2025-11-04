<script>
  export let article;
  
  // 格式化日期函数
  function formatDate(dateString) {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch (e) {
      return '';
    }
  }
  
  // 提取点赞数量，支持多种可能的字段名，确保返回数字
  function getLikesCount() {
    const value = article.likes_count ?? article.likes ?? 0;
    return Number(value) || 0;
  }
  
  // 提取评论数量，支持多种可能的字段名，确保返回数字
  function getCommentsCount() {
    const value = article.comments_count ?? article.comments ?? 0;
    return Number(value) || 0;
  }
  
  // 提取收藏数量，支持多种可能的字段名，确保返回数字
  function getFavoritesCount() {
    const value = article.favorites_count ?? article.favorites ?? 0;
    return Number(value) || 0;
  }
  
  // 安全获取文章ID
  function getArticleId() {
    return article.id ?? article.article_id;
  }
  
  // 安全获取文章内容并过滤HTML标签，用于生成摘要
  function getArticleContent() {
    const content = String(article.content || '');
    
    // 使用DOMParser安全地移除HTML标签
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(content, 'text/html');
      // 获取纯文本内容
      let text = doc.body.textContent || doc.body.innerText || '';
      // 移除多余的空白字符
      text = text.replace(/\s+/g, ' ').trim();
      return text;
    } catch (e) {
      // 如果DOMParser不可用或出错，使用正则表达式作为备选方案
      return content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    }
  }
</script>

<a href="/articles/{getArticleId()}" class="article-card">
  <h3>{article.title || 'Untitled'}</h3>
  <p class="article-excerpt">{getArticleContent().substring(0, 100)}...</p>
  <div class="article-meta">
    <span>{formatDate(article.created_at)}</span>
    <span>·</span>
    <span>{getLikesCount()} 点赞</span>
    <span>·</span>
    <span>{getCommentsCount()} 评论</span>
    <span>·</span>
    <span>{getFavoritesCount()} 收藏</span>
  </div>
</a>

<style>
  .article-card {
    padding: 1.5rem;
    border: 1px solid #e5e7eb;
    border-radius: 6px;
    text-decoration: none;
    color: inherit;
    transition: all 0.2s ease;
  }
  
  .article-card:hover {
    background-color: #f9fafb;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  }
  
  .article-card h3 {
    margin: 0 0 0.5rem 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: #1f2937;
  }
  
  .article-excerpt {
    color: #4b5563;
    line-height: 1.6;
    margin-bottom: 1rem;
  }
  
  .article-meta {
    font-size: 0.875rem;
    color: #6b7280;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
</style>
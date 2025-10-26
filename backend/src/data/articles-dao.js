import { getDatabase } from "./database.js";

/**
 * Get all articles with basic info
 * @returns {Promise<Array>} Array of articles
 */
export async function getAllArticles() {
  const db = await getDatabase();
  
  const articles = await db.all(`
    SELECT 
      a.article_id,
      a.title,
      a.content,
      a.user_id,
      a.created_at,
      a.updated_at,
      u.username as author_name
    FROM articles a
    JOIN users u ON a.user_id = u.user_id
    ORDER BY a.created_at DESC
  `);

  return articles;
}

/**
 * Get article by ID with author info
 * @param {number} articleId - Article ID
 * @returns {Promise<Object|null>} Article object or null if not found
 */
export async function getArticleById(articleId) {
  const db = await getDatabase();
  
  const article = await db.get(`
    SELECT 
      a.article_id,
      a.title,
      a.content,
      a.user_id,
      a.created_at,
      a.updated_at,
      u.username as author_name
    FROM articles a
    JOIN users u ON a.user_id = u.user_id
    WHERE a.article_id = ?
  `, [articleId]);

  return article;
}


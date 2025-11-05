import { getDatabase } from "./database.js";

/**
 * 收藏文章
 * @param {number} userId - 用户ID
 * @param {number} articleId - 文章ID
 * @returns {Promise<object>} 操作结果
 */
export async function addFavorite(userId, articleId) {
  const db = await getDatabase();
  
  try {
    const result = await db.run(
      "INSERT INTO article_favorites (user_id, article_id) VALUES (?, ?)",
      [userId, articleId]
    );
    
    return {
      favoriteId: result.lastID,
      message: "Article favorited successfully"
    };
  } catch (error) {
    // 处理唯一约束冲突（已收藏）
    if (error.message.includes("UNIQUE constraint failed")) {
      throw new Error("Article already favorited");
    }
    console.error("Error adding favorite:", error);
    throw new Error("Failed to add favorite");
  }
}

/**
 * 取消收藏
 * @param {number} userId - 用户ID
 * @param {number} articleId - 文章ID
 * @returns {Promise<object>} 操作结果
 */
export async function removeFavorite(userId, articleId) {
  const db = await getDatabase();
  
  try {
    const result = await db.run(
      "DELETE FROM article_favorites WHERE user_id = ? AND article_id = ?",
      [userId, articleId]
    );
    
    if (result.changes === 0) {
      throw new Error("Article not favorited");
    }

    return {
      message: "Favorite removed successfully"
    };
  } catch (error) {
    console.error("Error removing favorite:", error);
    throw error;
  }
}

/**
 * 检查用户是否已收藏文章
 * @param {number} userId - 用户ID
 * @param {number} articleId - 文章ID
 * @returns {Promise<boolean>} 是否已收藏
 */
export async function isArticleFavorited(userId, articleId) {
  const db = await getDatabase();
  
  try {
    const result = await db.get(
      "SELECT * FROM article_favorites WHERE user_id = ? AND article_id = ?",
      [userId, articleId]
    );
    
    return result !== undefined;
  } catch (error) {
    console.error("Error checking favorite status:", error);
    throw new Error("Failed to check favorite status");
  }
}

/**
 * 获取用户的收藏文章列表
 * @param {number} userId - 用户ID
 * @param {object} options - 选项
 * @param {string} options.sortBy - 排序方式
 * @param {number} options.limit - 限制数量
 * @param {number} options.offset - 偏移量
 * @returns {Promise<Array>} 收藏文章列表
 */
export async function getUserFavorites(userId, { sortBy = "date", limit = 10, offset = 0 } = {}) {
  const db = await getDatabase();

  let sql = `
    SELECT a.*, u.username, u.profile_pic_url, af.favorited_at,
           (SELECT COUNT(*) FROM comments WHERE article_id = a.article_id) as comments_count
    FROM article_favorites af
    JOIN articles a ON af.article_id = a.article_id
    JOIN users u ON a.user_id = u.user_id
    WHERE af.user_id = ? AND a.is_draft = 0
  `;
  
  const params = [userId];
  
  // 排序
  if (sortBy === "title") sql += " ORDER BY a.title COLLATE NOCASE ASC";
  else if (sortBy === "username") sql += " ORDER BY u.username COLLATE NOCASE ASC";
  else if (sortBy === "likes") sql += " ORDER BY a.likes DESC";
  else sql += " ORDER BY af.favorited_at DESC";
  
  // 分页
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);
  
  try {
    return await db.all(sql, params);
  } catch (error) {
    console.error("Error fetching user favorites:", error);
    throw new Error("Failed to fetch favorites");
  }
}

/**
 * 获取文章的收藏数量
 * @param {number} articleId - 文章ID
 * @returns {Promise<number>} 收藏数量
 */
export async function getArticleFavoriteCount(articleId) {
  const db = await getDatabase();
  
  try {
    const result = await db.get(
      "SELECT COUNT(*) as count FROM article_favorites WHERE article_id = ?",
      [articleId]
    );
    
    return result.count;
  } catch (error) {
    console.error("Error getting favorite count:", error);
    throw new Error("Failed to get favorite count");
  }
}
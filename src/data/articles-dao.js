import { getDatabase } from "./database.js";

// /**
//  * Get all articles with basic info
//  * @returns {Promise<Array>} Array of articles
//  */
// export async function getAllArticles() {
//   const db = await getDatabase();
  
//   const articles = await db.all(`
//     SELECT 
//       a.article_id,
//       a.title,
//       a.content,
//       a.user_id,
//       a.created_at,
//       a.updated_at,
//       u.username as author_name
//     FROM articles a
//     JOIN users u ON a.user_id = u.user_id
//     ORDER BY a.created_at DESC
//   `);

//   return articles;
// }

/**
 * 获取所有文章（支持搜索、排序、个人文章筛选）
 * 接收参数：
 * - q: 搜索关键词（可选）
 * - sortBy: 排序方式，可选值：date|title|username（默认：date）
 * - my: 是否只获取个人文章（默认：false）
 * - userId: 用户ID（当my为true时使用）
 */
export async function getArticles({ q, sortBy = "date", my = false, userId = null } = {}) {
    const db = await getDatabase();

    let sql = `
    SELECT a.*, u.username, u.profile_pic_url, a.likes
    FROM articles a 
    JOIN users u ON a.user_id = u.user_id
  `;
    const params = [];

    if (q) {
        sql += ` WHERE (a.title LIKE ? OR a.content LIKE ?)`;
        params.push(`%${q}%`, `%${q}%`);
    }

    if (my && userId) {
        if (!q) sql += " WHERE ";
        else sql += " AND ";
        sql += " a.user_id = ? ";
        params.push(userId);
    }

    if (sortBy === "title") sql += " ORDER BY a.title COLLATE NOCASE ASC";
    else if (sortBy === "username") sql += " ORDER BY u.username COLLATE NOCASE ASC";
    else sql += " ORDER BY a.created_at DESC";

    try {
        const rows = await db.all(sql, params);
        return rows;
    } catch (e) {
        console.error("Error getting articles:", e);
        throw new Error("Failed to get articles");
    }
}


/**
 * 根据ID获取单篇文章
 * 接收参数 articleId：文章ID
 */
export async function getArticleById(articleId) {
    const db = await getDatabase();
    const article = await db.get(
        "SELECT a.*, u.username, u.profile_pic_url, a.likes FROM articles a JOIN users u ON a.user_id = u.user_id WHERE a.article_id = ?",
        [articleId]
    );
    return article;
}

/**
 * 获取文章点赞信息（点赞状态和总数）
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID
 */
export async function getArticleLikeInfo(articleId, userId) {
    const [liked, likes] = await Promise.all([
        isArticleLiked(articleId, userId),
        countArticleLikes(articleId)
    ]);

    return { liked, likes };
}

/**
 * 统计文章点赞数
 * 接收参数 articleId：文章ID
 */
export async function countArticleLikes(articleId) {
    const db = await getDatabase();
    const { count } = await db.get("SELECT COUNT(*) as count FROM article_likes WHERE article_id = ?", [articleId]);
    return count;
}

/**
 * 检查用户是否已点赞文章
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID
 */
export async function isArticleLiked(articleId, userId) {
    const db = await getDatabase();
    const row = await db.get(
        "SELECT 1 FROM article_likes WHERE article_id = ? AND user_id = ?",
        [articleId, userId]
    );
    return !!row;
}

/**
 * 切换文章点赞状态（点赞/取消点赞）
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID
 */
export async function toggleArticleLike(articleId, userId) {
    const db = await getDatabase();

    const existing = await db.get(
        "SELECT * FROM article_likes WHERE user_id = ? AND article_id = ?",
        [userId, articleId]
    );

    if (existing) {
        // 取消点赞
        await db.run("DELETE FROM article_likes WHERE user_id = ? AND article_id = ?", [userId, articleId]);
        await db.run("UPDATE articles SET likes = likes - 1 WHERE article_id = ?", [articleId]);
        return { liked: false };
    } else {
        // 添加点赞
        await db.run("INSERT INTO article_likes (user_id, article_id) VALUES (?, ?)", [userId, articleId]);
        await db.run("UPDATE articles SET likes = likes + 1 WHERE article_id = ?", [articleId]);
        return { liked: true };
    }
}


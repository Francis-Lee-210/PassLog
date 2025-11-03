import { getDatabase, getCurrentTimestamp } from "./database.js";
import * as notificationsDao from "./notifications-dao.js";

/**
 * 获取所有文章（支持搜索、排序、个人文章筛选、作者筛选和分页）
 * 接收参数：
 * - q: 搜索关键词（可选）
 * - sortBy: 排序方式，可选值：date|title|username|likes（默认：date）
 * - my: 是否只获取个人文章（默认：false）
 * - userId: 用户ID（当my为true时使用）
 * - author_id: 指定作者ID（可选）
 * - limit: 返回数量限制（可选，默认不限）
 * - offset: 偏移量（可选，默认0）
 */
export async function getArticles({ q, sortBy = "date", my = false, userId = null, author_id = null, limit = null, offset = 0 } = {}) {
    const db = await getDatabase();

    let sql = `
    SELECT a.*, u.username, u.profile_pic_url, a.likes,
           (SELECT COUNT(*) FROM comments WHERE article_id = a.article_id) as comments_count,
           (SELECT COUNT(*) FROM article_favorites WHERE article_id = a.article_id) as favorites_count
    FROM articles a 
    JOIN users u ON a.user_id = u.user_id
  `;
    const params = [];

    // 始终只展示已发布文章（排除草稿）
    sql += " WHERE a.is_draft = 0 ";

    if (q) {
        sql += " AND (a.title LIKE ? OR a.content LIKE ?)";
        params.push(`%${q}%`, `%${q}%`);
    }

    if (my && userId) {
        sql += " AND a.user_id = ? ";
        params.push(userId);
    }

    // 根据指定作者筛选文章
    if (author_id) {
        sql += " AND a.user_id = ? ";
        params.push(author_id);
    }

    // 排序逻辑
    if (sortBy === "title") sql += " ORDER BY a.title COLLATE NOCASE ASC";
    else if (sortBy === "username") sql += " ORDER BY u.username COLLATE NOCASE ASC";
    else if (sortBy === "likes") sql += " ORDER BY a.likes DESC";
    else sql += " ORDER BY a.created_at DESC";

    // 分页逻辑
    if (limit !== null) {
        sql += " LIMIT ?";
        params.push(limit);
        if (offset > 0) {
            sql += " OFFSET ?";
            params.push(offset);
        }
    }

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
        `SELECT a.*, u.username, u.profile_pic_url, a.likes,
           (SELECT COUNT(*) FROM comments WHERE article_id = a.article_id) as comments_count,
           (SELECT COUNT(*) FROM article_favorites WHERE article_id = a.article_id) as favorites_count
        FROM articles a JOIN users u ON a.user_id = u.user_id WHERE a.article_id = ?`,
        [articleId]
    );
    return article;
}

/**
 * 创建新文章
 * 接收参数：
 * - title: 文章标题
 * - content: 文章内容
 * - user_id: 作者用户ID
 * - header_image: 头部图片URL（可选）
 */
export async function createArticle({ title, content, user_id, header_image = null }) {
    const db = await getDatabase();

    if (!title || !content) {
        throw new Error("Title and content are required");
    }

    const sql = `
    INSERT INTO articles (user_id, title, content, header_image)
    VALUES (?, ?, ?, ?)
  `;
    const result = await db.run(sql, [user_id, title, content, header_image]);

    return {
        id: result.lastID,
        message: "Article created"
    };
}

/**
 * 更新文章
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID（用于权限验证）
 * - title: 文章标题
 * - content: 文章内容
 * - header_image: 头部图片URL（可选）
 */
export async function updateArticle(articleId, userId, { title, content, header_image }) {
    const db = await getDatabase();

    // 检查文章是否存在
    const existing = await db.get("SELECT * FROM articles WHERE article_id = ?", [articleId]);
    if (!existing) {
        throw new Error("Article not found");
    }

    // 检查权限
    if (existing.user_id !== userId) {
        throw new Error("Forbidden");
    }

    const now = getCurrentTimestamp();
    const sql = `
    UPDATE articles 
    SET title=?, content=?, header_image=?, updated_at=? 
    WHERE article_id=?
  `;
    await db.run(sql, [title, content, header_image, now, articleId]);

    return { message: "Article updated" };
}

/**
 * 删除文章
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID（用于权限验证）
 * - isAdmin: 是否为管理员（可选，默认为false）
 */
export async function deleteArticle(articleId, userId, isAdmin = false) {
    const db = await getDatabase();

    // 检查文章是否存在
    const existing = await db.get("SELECT * FROM articles WHERE article_id = ?", [articleId]);
    if (!existing) {
        throw new Error("Article not found");
    }

    // 检查权限：允许文章作者或管理员删除文章
    if (existing.user_id !== userId && !isAdmin) {
        throw new Error("Forbidden");
    }

    const sql = `DELETE FROM articles WHERE article_id = ?`;
    await db.run(sql, [articleId]);
    return true;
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
    } else {
        // 添加点赞
        const now = getCurrentTimestamp();
        await db.run("INSERT INTO article_likes (user_id, article_id, liked_at) VALUES (?, ?, ?)", [userId, articleId, now]);
        await db.run("UPDATE articles SET likes = likes + 1 WHERE article_id = ?", [articleId]);
        
        // Sprint 2 新增：获取文章作者信息，创建通知
        const article = await db.get("SELECT user_id FROM articles WHERE article_id = ?", [articleId]);
        if (article && article.user_id !== userId) { // 不给自己发通知
            const senderInfo = await db.get("SELECT username FROM users WHERE user_id = ?", [userId]);
            await notificationsDao.createNotification({
                recipientId: article.user_id,
                senderId: userId,
                type: 'article_like',
                content: `${senderInfo.username} 点赞了你的文章`,
                relatedId: articleId
            });
        }
        
    }
    
    // Sprint 2 新增：返回完整的点赞信息，包含状态和当前点赞数
    const article = await db.get("SELECT likes FROM articles WHERE article_id = ?", [articleId]);
    return {
        liked: !existing,
        likes: Math.max(0, article?.likes || 0) // 确保点赞数不为负数
    };
}

/**
 * 获取文章点赞信息（点赞状态和总数）
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID
 */
export async function getArticleLikeInfo(articleId, userId) {
    const db = await getDatabase();
    const article = await db.get("SELECT likes FROM articles WHERE article_id = ?", [articleId]);
    const liked = await isArticleLiked(articleId, userId);
    return { liked, likes: article?.likes || 0 };
}

import { getDatabase } from "./database.js";
import { ApiError } from "../middleware/errorHandler.js";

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
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to get articles");
    }
}

/**
 * 根据ID获取单篇文章
 * 接收参数 articleId：文章ID
 */
export async function getArticleById(articleId) {
    try {
        if (!articleId || isNaN(parseInt(articleId))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Valid article ID is required");
        }
        
        const db = await getDatabase();
        const article = await db.get(
            "SELECT a.*, u.username, u.profile_pic_url, a.likes FROM articles a JOIN users u ON a.user_id = u.user_id WHERE a.article_id = ?",
            [articleId]
        );
        
        return article;
    } catch (error) {
        console.error("Error getting article by ID:", error);
        if (error.code === "VALIDATION_ERROR") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to get article");
    }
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
    try {
        // 验证必填字段
        if (!title || !content || !user_id) {
            throw new ApiError(400, "VALIDATION_ERROR", "Title, content and user_id are required");
        }
        
        // 验证用户ID格式
        if (isNaN(parseInt(user_id))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Invalid user ID format");
        }
        
        const db = await getDatabase();
        const sql = `
        INSERT INTO articles (user_id, title, content, header_image)
        VALUES (?, ?, ?, ?)
      `;
        const result = await db.run(sql, [user_id, title, content, header_image]);

        return {
            id: result.lastID,
            message: "Article created"
        };
    } catch (error) {
        console.error("Error creating article:", error);
        if (error.code === "VALIDATION_ERROR") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to create article");
    }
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
    try {
        // 验证参数
        if (!articleId || isNaN(parseInt(articleId)) || !userId) {
            throw new ApiError(400, "VALIDATION_ERROR", "Valid article ID and user ID are required");
        }
        
        if (!title || !content) {
            throw new ApiError(400, "VALIDATION_ERROR", "Title and content are required");
        }
        
        const db = await getDatabase();

        // 检查文章是否存在
        const existing = await db.get("SELECT * FROM articles WHERE article_id = ?", [articleId]);
        if (!existing) {
            throw new ApiError(404, "NOT_FOUND", "Article not found");
        }

        // 检查权限
        if (existing.user_id !== userId) {
            throw new ApiError(403, "FORBIDDEN", "Not authorized to edit this article");
        }

        const sql = `
        UPDATE articles 
        SET title=?, content=?, header_image=?, updated_at=datetime('now') 
        WHERE article_id=?
      `;
        await db.run(sql, [title, content, header_image, articleId]);

        return { message: "Article updated" };
    } catch (error) {
        console.error("Error updating article:", error);
        if (error.code === "VALIDATION_ERROR" || error.code === "NOT_FOUND" || error.code === "FORBIDDEN") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to update article");
    }
}

/**
 * 删除文章
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID（用于权限验证）
 * - isAdmin: 是否为管理员（可选，默认为false）
 */
export async function deleteArticle(articleId, userId, isAdmin = false) {
    try {
        // 验证参数
        if (!articleId || isNaN(parseInt(articleId)) || !userId) {
            throw new ApiError(400, "VALIDATION_ERROR", "Valid article ID and user ID are required");
        }
        
        const db = await getDatabase();

        // 检查文章是否存在
        const existing = await db.get("SELECT * FROM articles WHERE article_id = ?", [articleId]);
        if (!existing) {
            throw new ApiError(404, "NOT_FOUND", "Article not found");
        }

        // 检查权限：允许文章作者或管理员删除文章
        if (existing.user_id !== userId && !isAdmin) {
            throw new ApiError(403, "FORBIDDEN", "Not authorized to delete this article");
        }

        const sql = `DELETE FROM articles WHERE article_id = ?`;
        await db.run(sql, [articleId]);
        return true;
    } catch (error) {
        console.error("Error deleting article:", error);
        if (error.code === "VALIDATION_ERROR" || error.code === "NOT_FOUND" || error.code === "FORBIDDEN") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to delete article");
    }
}

/**
 * 统计文章点赞数
 * 接收参数 articleId：文章ID
 */
export async function countArticleLikes(articleId) {
    try {
        if (!articleId || isNaN(parseInt(articleId))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Valid article ID is required");
        }
        
        const db = await getDatabase();
        const result = await db.get("SELECT COUNT(*) as count FROM article_likes WHERE article_id = ?", [articleId]);
        return result ? result.count : 0;
    } catch (error) {
        console.error("Error counting article likes:", error);
        if (error.code === "VALIDATION_ERROR") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to count article likes");
    }
}

/**
 * 检查用户是否已点赞文章
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID
 */
export async function isArticleLiked(articleId, userId) {
    try {
        if (!articleId || isNaN(parseInt(articleId)) || !userId || isNaN(parseInt(userId))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Valid article ID and user ID are required");
        }
        
        const db = await getDatabase();
        const row = await db.get(
            "SELECT 1 FROM article_likes WHERE article_id = ? AND user_id = ?",
            [articleId, userId]
        );
        return !!row;
    } catch (error) {
        console.error("Error checking if article is liked:", error);
        if (error.code === "VALIDATION_ERROR") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to check article like status");
    }
}

/**
 * 切换文章点赞状态（点赞/取消点赞）
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID
 */
export async function toggleArticleLike(articleId, userId) {
    try {
        // 验证参数
        if (!articleId || isNaN(parseInt(articleId)) || !userId || isNaN(parseInt(userId))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Valid article ID and user ID are required");
        }
        
        const db = await getDatabase();

        // 开始事务
        await db.run("BEGIN TRANSACTION");
        
        try {
            const existing = await db.get(
                "SELECT * FROM article_likes WHERE user_id = ? AND article_id = ?",
                [userId, articleId]
            );

            if (existing) {
                // 取消点赞
                await db.run("DELETE FROM article_likes WHERE user_id = ? AND article_id = ?", [userId, articleId]);
                await db.run("UPDATE articles SET likes = likes - 1 WHERE article_id = ?", [articleId]);
                await db.run("COMMIT");
                return { liked: false };
            } else {
                // 添加点赞
                await db.run("INSERT INTO article_likes (user_id, article_id) VALUES (?, ?)", [userId, articleId]);
                await db.run("UPDATE articles SET likes = likes + 1 WHERE article_id = ?", [articleId]);
                await db.run("COMMIT");
                return { liked: true };
            }
        } catch (transactionError) {
            // 回滚事务
            await db.run("ROLLBACK");
            throw transactionError;
        }
    } catch (error) {
        console.error("Error toggling article like:", error);
        if (error.code === "VALIDATION_ERROR") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to toggle article like");
    }
}

/**
 * 获取文章点赞信息（点赞状态和总数）
 * 接收参数：
 * - articleId: 文章ID
 * - userId: 用户ID
 */
export async function getArticleLikeInfo(articleId, userId) {
    try {
        // 验证参数
        if (!articleId || isNaN(parseInt(articleId)) || !userId || isNaN(parseInt(userId))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Valid article ID and user ID are required");
        }
        
        const [liked, likes] = await Promise.all([
            isArticleLiked(articleId, userId),
            countArticleLikes(articleId)
        ]);

        return { liked, likes };
    } catch (error) {
        console.error("Error getting article like info:", error);
        if (error.code === "VALIDATION_ERROR") {
            throw error;
        }
        throw new ApiError(500, "INTERNAL_ERROR", "Failed to get article like information");
    }
}
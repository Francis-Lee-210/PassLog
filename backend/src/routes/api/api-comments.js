import express from "express";
import { getDatabase } from "../../data/database.js";
import { authRequired } from "../../middleware/auth.js";
import * as commentsDao from "../../data/comments-dao.js";

const router = express.Router();

// 获取某篇文章的全部评论（扁平数组，前端负责树化）
router.get("/articles/:id/comments", async (req, res) => {
    const db = await getDatabase();
    const articleId = Number(req.params.id);
    const rows = await db.all(`
    SELECT c.comment_id, c.article_id, c.user_id, c.content, c.parent_id, c.created_at,
          u.username, u.profile_pic_url
    FROM comments c
    JOIN users u ON c.user_id = u.user_id
    WHERE c.article_id = ?
    ORDER BY c.created_at ASC
  `, [articleId]);
    res.json(rows);
});

// 发表评论 / 回复
router.post("/articles/:id/comments", authRequired, async (req, res) => {
    const articleId = Number(req.params.id);
    const userId = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
    const { content, parent_id } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Empty content" });

    try {
        const comment = await commentsDao.createComment({
            content: content.trim(),
            user_id: userId,
            article_id: articleId,
            parent_id: parent_id || null
        });
        res.status(201).json({ message: "Comment posted", id: comment.comment_id });
    } catch (error) {
        console.error("Error creating comment:", error);
        res.status(500).json({ error: "Failed to create comment" });
    }
});

// 删除评论（本人或文章作者）
router.delete("/articles/comments/:id", authRequired, async (req, res) => {
    const db = await getDatabase();
    const commentId = Number(req.params.id);
    const userId = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段

    try {
        // 检查评论是否存在
        const comment = await db.get("SELECT * FROM comments WHERE comment_id = ?", [commentId]);
        if (!comment) return res.status(404).json({ error: "Comment not found" });

        // 验证权限
        const article = await db.get("SELECT * FROM articles WHERE article_id = ?", [comment.article_id]);
        if (comment.user_id !== userId && article.user_id !== userId) {
            return res.status(403).json({ error: "Forbidden" });
        }

        // 使用事务确保数据一致性
        await db.run("BEGIN TRANSACTION");
        
        // 清理与该评论相关的所有通知
        // 包括评论回复通知和评论点赞通知
        await db.run(
            "DELETE FROM notifications WHERE related_id = ? AND (type = 'comment_reply' OR type = 'comment_like')",
            [commentId]
        );
        
        // 删除评论
        await db.run("DELETE FROM comments WHERE comment_id = ?", [commentId]);
        
        // 提交事务
        await db.run("COMMIT");
        
        res.status(204).end();
    } catch (error) {
        // 发生错误时回滚事务
        await db.run("ROLLBACK");
        console.error("Error deleting comment and related notifications:", error);
        res.status(500).json({ error: "Failed to delete comment" });
    }
});

export default router;
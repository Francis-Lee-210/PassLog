import express from "express";
import { getDatabase } from "../../data/database.js";
import { authRequired } from "../../middleware/auth.js";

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
    const db = await getDatabase();
    const articleId = Number(req.params.id);
    const userId = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
    const { content, parent_id } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Empty content" });

    const result = await db.run(
        `INSERT INTO comments (article_id, user_id, content, parent_id)
     VALUES (?, ?, ?, ?)`,
        [articleId, userId, content.trim(), parent_id || null]
    );
    res.status(201).json({ message: "Comment posted", id: result.lastID });
});

// 删除评论（本人或文章作者）
router.delete("/articles/comments/:id", authRequired, async (req, res) => {
    const db = await getDatabase();
    const commentId = Number(req.params.id);
    const userId = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段

    const comment = await db.get("SELECT * FROM comments WHERE comment_id = ?", [commentId]);
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    const article = await db.get("SELECT * FROM articles WHERE article_id = ?", [comment.article_id]);
    if (comment.user_id !== userId && article.user_id !== userId) {
        return res.status(403).json({ error: "Forbidden" });
    }

    await db.run("DELETE FROM comments WHERE comment_id = ?", [commentId]);
    res.status(204).end();
});

export default router;
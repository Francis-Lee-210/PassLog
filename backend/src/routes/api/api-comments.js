import express from "express";
import * as commentsDao from "../../data/comments-dao.js";
import { authRequired, authOptional } from "../../middleware/auth.js";
import { getDatabase } from "../../data/database.js";

const router = express.Router();

// 获取某篇文章的全部评论
router.get("/:id/comments", authOptional, async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "Missing articleId parameter" });
    }
    const articleId = Number(id);
    if (!Number.isFinite(articleId)) {
      return res.status(400).json({ error: "Invalid articleId parameter" });
    }
    const user_id = req.user?.id ?? 0; // 未登录用户使用 0
    const comments = await commentsDao.getCommentsByArticleId(articleId, user_id);
    res.json(comments);
  } catch (err) {
    console.error("Error fetching comments:", err);
    res.status(500).json({ error: "Failed to fetch comments" });
  }
});

// 发表评论 / 回复
router.post("/:id/comments", authRequired, async (req, res) => {
    try {
    const article_id = Number(req.params.id); //发表评论的接口是 POST /api/articles/:id/comments，前端只在 body 里传 content 和 parent_id，不传 article_id。因此后端应该从路径参数 req.params.id 提取 article_id，而不是从 req.body 中读取
    const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
    const { content, parent_id } = req.body;  // 读取请求体参数
    
    // 检测用户是否登录，null 会同时匹配 null 和 undefined
    if (user_id == null) {
        return res.status(401).json({ code: "UNAUTHORIZED", message: "login required" });
    }

    if (!content) {
      return res.status(400).json({ error: "content and article_id are required" });
    }

    const newComment = await commentsDao.createComment({
      content,
      user_id,
      article_id,
      parent_id,
    });

    res.json({ message: "Comment created successfully", comment: newComment });
  } catch (err) {
    console.error("Error creating comment:", err);
    res.status(500).json({ error: "Failed to create comment" });
  }
});

// 删除评论（本人或文章作者）
router.delete("/comments/:id", authRequired, async (req, res) => {
  try {
    const commentId = Number(req.params.id);
    const user_id = req.user.id;

    // 权限校验，判断当前用户是否有删除权限（本人或文章作者）
    // isOwner 判断这个评论是不是当前登录用户所发
    // isArticleAuthor 判断当前登录的是不是这条评论归属的文章作者
    const comment = await commentsDao.getCommentWithArticleAuthor(commentId);
    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    const isOwner = comment.user_id === user_id;
    const isArticleAuthor = comment.article_author_id === user_id;

    if (!isOwner && !isArticleAuthor) {
      return res.status(403).json({ error: "Not authorized to delete this comment" });
    }

    // 获取数据库连接
    const db = await getDatabase();

    try {
      // 使用事务确保数据一致性
      await db.run("BEGIN TRANSACTION");

      // 清理与该评论相关的所有通知
      // 包括评论回复通知和评论点赞通知
      await db.run(
        "DELETE FROM notifications WHERE related_id = ? AND (type = 'comment_reply' OR type = 'comment_like')",
        [commentId]
      );

      await commentsDao.deleteComment(commentId);

      // 提交事务
      await db.run("COMMIT");
      res.status(204).end();
    } catch (transactionErr) {
      // 发生错误时回滚事务
      await db.run("ROLLBACK");
      throw transactionErr;
    }
  } catch (err) {
    console.error("Error deleting comment and related notifications:", err);
    res.status(500).json({ error: "Failed to delete comment" });
  }
});

/**
 * POST /api/articles/comments/:commentId/like
 * Toggle comment like (点赞/取消点赞评论)
 * Returns current state after operation: {liked: boolean, like_count: number}
 */
router.post("/comments/:commentId/like", authRequired, async (req, res) => {
  try {
    const commentId = Number(req.params.commentId);
    const userId = req.user.id;

    const result = await commentsDao.toggleCommentLike(commentId, userId);
    res.json(result);
  } catch (err) {
    console.error("Error toggling comment like:", err);
    res.status(500).json({ error: "Failed to toggle like" });
  }
});

/**
 * DELETE api/articles/comments/:commentId/like
 * Toggle comment like (same as POST, for backward compatibility)
 * Returns current state after operation: {liked: boolean, like_count: number}
 */
router.delete("/comments/:commentId/like", authRequired, async (req, res) => {
  try {
    const commentId = Number(req.params.commentId);
    const userId = req.user.id;

    const result = await commentsDao.toggleCommentLike(commentId, userId);
    res.json(result);
  } catch (err) {
    console.error("Error toggling comment like:", err);
    res.status(500).json({ error: "Failed to toggle like" });
  }
});



export default router;
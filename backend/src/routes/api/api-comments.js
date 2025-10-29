import express from "express";
import * as commentsDao from "../../data/comments-dao.js";
import { authRequired } from "../../middleware/auth.js";
import { ApiError, createNotFoundError, createForbiddenError } from "../../middleware/errorHandler.js";

const router = express.Router();

/**
 * POST /api/comments/:articleId
 * 通过文章ID路径参数创建评论（RESTful风格）
 */
router.post("/:articleId", authRequired, async (req, res, next) => {
  try {
    const { articleId } = req.params;
    const { content, parent_id } = req.body;
    const user_id = req.user.id; // 从JWT载荷中获取用户ID

    if (!content) {
      throw new ApiError(400, "BAD_REQUEST", "Content is required");
    }

    const newComment = await commentsDao.createComment({
      content,
      article_id: articleId,
      parent_id,
      user_id,
    });

    res.json({ code: "SUCCESS", message: "Comment created successfully", comment: newComment });
  } catch (err) {
    console.error("Error creating comment:", err);
    next(err);
  }
});

/**
 * GET /api/comments/:articleId
 * 获取某篇文章下的所有评论
 */
router.get("/:articleId", async (req, res, next) => {
  try {
    const { articleId } = req.params;   // 从路径参数中读取 articleId（字符串类型）。例如请求 URL 为 /api/comments/123，则 articleId 为 "123"
    if (!articleId) {
      throw new ApiError(400, "BAD_REQUEST", "Missing articleId parameter");
    }
    const user_id = req.user?.id || null; // 获取用户ID，如果未登录则为null
    const comments = await commentsDao.getCommentsByArticleId(articleId, user_id);  // 调用数据访问层（DAO）方法，按文章ID查询该文章的所有评论
    res.json({ code: "SUCCESS", comments });   // 将查询到的评论列表以 JSON 格式返回给客户端。
  } catch (err) {   // 如果在处理过程中出现异常（比如数据库错误），返回 500 服务端错误，并输出错误日志
    console.error("Error fetching comments:", err);
    next(err);
  }
});

/**
 * POST /api/comments
 * 创建评论
 */
router.post("/", authRequired, async (req, res, next) => {
  try {
    const { content, article_id, parent_id } = req.body;  // 读取请求体参数
    const user_id = req.user.id; // 从JWT载荷中获取用户ID

    if (!content || !article_id) {
      throw new ApiError(400, "BAD_REQUEST", "Content and article_id are required");
    }

    const newComment = await commentsDao.createComment({
      content,
      article_id,
      parent_id,
      user_id,
    });

    res.json({ code: "SUCCESS", message: "Comment created successfully", comment: newComment });
  } catch (err) {
    console.error("Error creating comment:", err);
    next(err);
  }
});

/**
 * DELETE /api/comments/:id
 * 删除评论（评论本人、文章作者或管理员）
 */
router.delete("/:commentId", authRequired, async (req, res, next) => {
  try {
    const commentId = req.params.commentId;
    const user_id = req.user.id; // 从JWT载荷中获取用户ID
    const isAdmin = req.user.isAdmin; // 从JWT载荷中获取管理员权限信息

    const comment = await commentsDao.getCommentWithArticleAuthor(commentId);
    if (!comment) {
      throw new ApiError(404, "NOT_FOUND", "Comment not found");
    }

    const isOwner = comment.user_id === user_id;
    const isArticleAuthor = comment.article_author_id === user_id;

    if (!isOwner && !isArticleAuthor && !isAdmin) {
      throw new ApiError(403, "FORBIDDEN", "Not authorized to delete this comment");
    }

    await commentsDao.deleteComment(commentId);
    res.json({ code: "SUCCESS", message: "Comment deleted successfully" });
  } catch (err) {
    console.error("Error deleting comment:", err);
    next(err);
  }
});

/**
 * POST /api/comments/:commentId/likes
 * 点赞评论（需登录）
 */
router.post("/:commentId/likes", authRequired, async (req, res, next) => {
  try {
    const commentId = req.params.commentId;
    const user_id = req.user.id; // 从JWT载荷中获取用户ID

    await commentsDao.likeComment(commentId, user_id);
    res.json({ code: "SUCCESS", message: "Liked successfully" });
  } catch (err) {
    console.error("Error liking comment:", err);
    next(err);
  }
});

/**
 * DELETE /api/comments/:commentId/likes
 * 取消点赞（需登录）
 */
router.delete("/:commentId/likes", authRequired, async (req, res, next) => {
  try {
    const commentId = req.params.commentId;
    const user_id = req.user.id; // 从JWT载荷中获取用户ID

    await commentsDao.unlikeComment(commentId, user_id);
    res.json({ code: "SUCCESS", message: "Unliked successfully" });
  } catch (err) {
    console.error("Error unliking comment:", err);
    next(err);
  }
});

export default router;

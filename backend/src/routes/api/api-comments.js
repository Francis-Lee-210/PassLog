import express from "express";
import * as commentsDao from "../../data/comments-dao.js";

const router = express.Router();

/**
 * GET /api/comments/:articleId
 * 获取某篇文章下的所有评论
 */
router.get("/:articleId", async (req, res) => {
  try {
    const { articleId } = req.params;   // 从路径参数中读取 articleId（字符串类型）。例如请求 URL 为 /api/comments/123，则 articleId 为 "123"
    if (!articleId) {
      return res.status(400).json({ error: "Missing articleId parameter" });
    }
    const user_id = req.user?.user_id || 1; // ⚠️ 登录系统后修改
    const comments = await commentsDao.getCommentsByArticleId(articleId, user_id);  // 调用数据访问层（DAO）方法，按文章ID查询该文章的所有评论
    res.json(comments);   // 将查询到的评论列表以 JSON 格式返回给客户端。
  } catch (err) {   // 如果在处理过程中出现异常（比如数据库错误），返回 500 服务端错误，并输出错误日志
    console.error("Error fetching comments:", err);
    res.status(500).json({ error: "Failed to fetch comments" });
  }
});

/**
 * POST /api/comments
 * 创建评论
 */
router.post("/", async (req, res) => {
  try {
    const { content, article_id, parent_id } = req.body;  // 读取请求体参数
    // const user_id = req.user.user_id;
    const user_id = req.user?.user_id || 1; // ⚠️ 登录系统后修改； req.user（通常由登录鉴权中间件注入）里可以读取当前登录用户的 user_id。
    
    // 检测用户是否登录，null 会同时匹配 null 和 undefined
    if (user_id == null) {
        return res.status(401).json({ code: "UNAUTHORIZED", message: "login required" });
    }

    if (!content || !article_id) {
      return res.status(400).json({ error: "content and article_id are required" });
    }

    const newComment = await commentsDao.createComment({
      content,
      article_id,
      parent_id,
      user_id,
    });

    res.json({ message: "Comment created successfully", comment: newComment });
  } catch (err) {
    console.error("Error creating comment:", err);
    res.status(500).json({ error: "Failed to create comment" });
  }
});

/**
 * DELETE /api/comments/:id
 * 删除评论（评论本人或文章作者） ⚠️完成登录系统后，记得写管理员判断
 */
router.delete("/:commentId", async (req, res) => {
  try {
    const commentId = req.params.commentId;
    const user_id = req.user?.user_id || 1;

    const comment = await commentsDao.getCommentWithArticleAuthor(commentId);
    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    const isOwner = comment.user_id === user_id;
    const isArticleAuthor = comment.article_author_id === user_id;
    //const isAdmin = req.user.is_admin === 1; //还没做管理员的判断

    if (!isOwner && !isArticleAuthor) {
      return res.status(403).json({ error: "Not authorized to delete this comment" });
    }

    await commentsDao.deleteComment(commentId);
    res.json({ message: "Comment deleted successfully" });
  } catch (err) {
    console.error("Error deleting comment:", err);
    res.status(500).json({ error: "Failed to delete comment" });
  }
});

/**
 * POST /api/comments/:commentId/like
 * 点赞评论
 */
router.post("/:commentId/like", async (req, res) => {
  try {
    const commentId = req.params.commentId;
    const user_id = req.user?.user_id || 1;

    await commentsDao.likeComment(commentId, user_id);
    res.json({ message: "Liked successfully" });
  } catch (err) {
    console.error("Error liking comment:", err);
    res.status(500).json({ error: "Failed to like comment" });
  }
});

/**
 * DELETE /api/comments/:commentId/like
 * 取消点赞
 */
router.delete("/:commentId/like", async (req, res) => {
  try {
    const commentId = req.params.commentId;
    const user_id = req.user?.user_id || 1;

    await commentsDao.unlikeComment(commentId, user_id);
    res.json({ message: "Unliked successfully" });
  } catch (err) {
    console.error("Error unliking comment:", err);
    res.status(500).json({ error: "Failed to unlike comment" });
  }
});

export default router;

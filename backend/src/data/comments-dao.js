import { getDatabase } from "./database.js";
import { ApiError } from "../middleware/errorHandler.js";

//构建树状评论结构（树状结构适合在前端展示嵌套评论），参数comments是一个数组 包含多个comment
function buildCommentTree(comments) {
  try {
    if (!Array.isArray(comments)) {
      throw new ApiError(400, "VALIDATION_ERROR", "Comments parameter must be an array");
    }
    
    const map = {};  // 一个对象，{}表示值的类型是键值对结构，通过comment_id快速查找评论
    const roots = []; // 一个数组，用来存储所有顶级评论（没有父评论的评论）

    comments.forEach((c) => {
      c.children = [];  // 每个评论对象都有一个children数组，用来存储子评论
      map[c.comment_id] = c; // 把每个评论对象添加到map中，键是comment_id，值是评论对象本身
    });

    comments.forEach((c) => {
      if (c.parent_id) {   // 如果评论有父评论ID
        const parent = map[c.parent_id]; // 通过map找到父评论
        if (parent) parent.children.push(c); // 将当前评论添加到父评论的children数组中
      } else {    // 如果评论没有有父评论ID
        roots.push(c);   // 将其添加到roots数组
      }
    });

    return roots;  // 最后返回 roots 数组，它包含了所有顶级评论，而每个顶级评论的 children 属性中又包含了它的所有直接回复，形成了一个树状结构
  } catch (error) {
    console.error("Error building comment tree:", error);
    if (error.code) {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to build comment tree structure");
  }
}

/**
 * 获取指定文章的所有评论（含嵌套、用户名、用户头像、点赞数）
 * 接收参数 articleId： article_id --文章ID
 * 接收参数 currentUserId： user_id --当前用户ID
 *
 * EXISTS（）：EXISTS 是 SQL 中的一个布尔条件，用于判断子查询是否返回任何结果。如果子查询至少返回一行 → EXISTS 返回 TRUE， 如果子查询没有返回任何行 → EXISTS 返回 FALSE。
 * SELECT 1 在这里其实是一个 无意义的“占位写法” —— 它不是真的要取出数字 1，而是告诉数据库：“只要能查到符合条件的行，我就认为这个子查询有结果
 */
export async function getCommentsByArticleId(articleId, currentUserId) {
  try {
    const db = await getDatabase();
    // 当用户未登录时，直接将liked_by_current_user设为0
    const sql = currentUserId ? `
      SELECT c.*, u.username, u.profile_pic_url,
            (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.comment_id) AS like_count, 
            EXISTS(
              SELECT 1 FROM comment_likes cl2
              WHERE cl2.comment_id = c.comment_id AND cl2.user_id = ?
            ) AS liked_by_current_user
      FROM comments c
      JOIN users u ON c.user_id = u.user_id
      WHERE c.article_id = ?
      ORDER BY c.created_at ASC;
    ` : `
      SELECT c.*, u.username, u.profile_pic_url,
            (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.comment_id) AS like_count, 
            0 AS liked_by_current_user
      FROM comments c
      JOIN users u ON c.user_id = u.user_id
      WHERE c.article_id = ?
      ORDER BY c.created_at ASC;
    `;
    
    const params = currentUserId ? [currentUserId, articleId] : [articleId];
    const comments = await db.all(sql, params);
    return buildCommentTree(comments);
  } catch (err) {
    console.error(`Error fetching comments for article ${articleId}:`, err);
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to fetch comments");
  }
}

/**
 * 创建新评论（对文章或评论）
 * 接收一个对象参数，包含：
 * - content: 评论内容（字符串）
 * - user_id: 评论用户ID（整数）
 * - article_id: 所属文章ID（整数）
 * - parent_id: 父评论ID（可选，整数），默认为null；前端点击“评论”按钮时UI 已经拿到这条评论对象或它的 comment_id；把这个 comment_id 作为 parent_id 一起提交到后端
 * 或者在API上：req.body携带 parent_id。比如 POST /api/comments，body 中包含 { content, user_id, article_id, parent_id }。顶级评论则把 parent_id 设为 null。
 */
export async function createComment({ content, user_id, article_id, parent_id = null }) {
  try {
    const db = await getDatabase();
    
    // 验证必填字段
    if (!content || !user_id || !article_id) {
      throw new ApiError(400, "VALIDATION_ERROR", "Content, user_id and article_id are required");
    }
    const sql = `
      INSERT INTO comments (content, user_id, article_id, parent_id)
      VALUES (?, ?, ?, ?)
    `;
    const result = await db.run(sql, [content, user_id, article_id, parent_id]);
    const comment = await db.get("SELECT * FROM comments WHERE comment_id = ?", [result.lastID]);
    
    if (!comment) {
      throw new ApiError(500, "INTERNAL_ERROR", "Failed to retrieve created comment");
    }
    
    return comment;
  } catch (error) {
    console.error("Error creating comment:", error);
    if (error.code === "VALIDATION_ERROR") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to create comment");
  }
}

/**
 *  删除评论（需先验证权限）
 *  接收参数 commentId： comment_id --评论ID
 *  - 权限在哪里验证：在“路由/控制器层”调用这个函数之前进行，比如在删除接口的处理流程中先检查当前用户是否有权删除该评论，常见规则：
- 当前用户是评论作者（comment.user_id）
- 或当前用户是文章作者（article.user_id）
- 或当前用户是管理员（user.is_admin = 1）
  可以先查询评论和文章作者信息，再决定是否允许删除。这个文件里已有一个getCommentWithArticleAuthor（）会返回评论和文章作者id，可用来在route做校验，然后再调用deleteComment（）函数删除。
- 额外说明（级联删除）：数据库中comment的 parent_id 有外键且 ON DELETE CASCADE，这意味着删除一条评论会自动级联删除它的子回复，以及依赖它的外键记录（比如该评论的点赞）。因此只要权限校验通过，执行删除即可，数据库会帮你清理相关子评论与关联记录。
 */
export async function deleteComment(commentId) {
  const db = await getDatabase();
  try {
    const sql = `DELETE FROM comments WHERE comment_id = ?`;
    const result = await db.run(sql, [commentId]);
    
    if (result.changes === 0) {
      throw new ApiError(404, "NOT_FOUND", "Comment not found or already deleted");
    }
    
    return true;
  } catch (error) {
    console.error("Error deleting comment:", error);
    if (error.code === "NOT_FOUND") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to delete comment");
  }
}

/**
 *  获取评论信息（含文章作者）
 * 返回一条“数据”对象，包含评论信息, 文章作者ID
 */
export async function getCommentWithArticleAuthor(commentId) {
  try {
    const db = await getDatabase();
    const sql = `
      SELECT c.*, a.user_id AS article_author_id
      FROM comments c
      JOIN articles a ON c.article_id = a.article_id
      WHERE c.comment_id = ?
    `;
    const comment = await db.get(sql, [commentId]);
    
    if (!comment) {
      throw new ApiError(404, "NOT_FOUND", "Comment not found");
    }
    
    return comment;
  } catch (error) {
    console.error("Error getting comment with article author:", error);
    if (error.code === "NOT_FOUND") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to get comment information");
  }
}

/**
 *  点赞评论（避免重复点赞）
 *  接收参数 commentId： comment_id --评论ID
 *  userId： user_id --用户ID
 */
export async function likeComment(commentId, userId) {
  try {
    const db = await getDatabase();
    
    // 验证参数
    if (!commentId || !userId) {
      throw new ApiError(400, "VALIDATION_ERROR", "Comment ID and user ID are required");
    }
    
    const sql = `
      INSERT OR IGNORE INTO comment_likes (comment_id, user_id)
      VALUES (?, ?)
    `;
    await db.run(sql, [commentId, userId]);
    return true;
  } catch (error) {
    console.error("Error liking comment:", error);
    if (error.code === "VALIDATION_ERROR") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to like comment");
  }
}

/**
 *  取消点赞
 *  接收参数 commentId： comment_id --评论ID
 *  userId： user_id --用户ID
 */
export async function unlikeComment(commentId, userId) {
  try {
    const db = await getDatabase();
    
    // 验证参数
    if (!commentId || !userId) {
      throw new ApiError(400, "VALIDATION_ERROR", "Comment ID and user ID are required");
    }
    
    const sql = `
      DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?
    `;
    await db.run(sql, [commentId, userId]);
    return true;
  } catch (error) {
    console.error("Error unliking comment:", error);
    if (error.code === "VALIDATION_ERROR") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to unlike comment");
  }
}

import { getDatabase } from "./database.js";
import { ApiError } from "../middleware/errorHandler.js";

// 获取所有用户（不包含密码哈希）
export async function getAllUsers() {
  try {
    const db = await getDatabase();
    const users = await db.all(`
      SELECT user_id, username, real_name, birthday, bio, profile_pic_url, is_admin
      FROM users
      ORDER BY user_id ASC
    `);
    return users;
  } catch (error) {
    console.error("Error fetching all users:", error);
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to fetch users");
  }
}

// 删除指定用户（返回受影响行数）
export async function deleteUserById(userId) {
  try {
    // 验证参数
    if (!userId || isNaN(parseInt(userId))) {
      throw new ApiError(400, "VALIDATION_ERROR", "Valid user ID is required");
    }
    
    const db = await getDatabase();
    
    // 开始事务
    await db.run("BEGIN TRANSACTION");
    
    try {
      // 先删除相关联的数据
      // 删除用户的文章点赞记录
      await db.run("DELETE FROM article_likes WHERE user_id = ?", [userId]);
      
      // 删除用户的评论点赞记录
      await db.run("DELETE FROM comment_likes WHERE user_id = ?", [userId]);
      
      // 删除用户的评论
      await db.run("DELETE FROM comments WHERE user_id = ?", [userId]);
      
      // 删除用户的文章
      await db.run("DELETE FROM articles WHERE user_id = ?", [userId]);
      
      // 删除用户
      const result = await db.run("DELETE FROM users WHERE user_id = ?", [userId]);
      
      await db.run("COMMIT");
      return result.changes; // 0 表示不存在该用户，>=1 表示删除成功
    } catch (transactionError) {
      // 回滚事务
      await db.run("ROLLBACK");
      throw transactionError;
    }
  } catch (error) {
    console.error(`Error deleting user with ID ${userId}:`, error);
    if (error.code === "VALIDATION_ERROR") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to delete user");
  }
}
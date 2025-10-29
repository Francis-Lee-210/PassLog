import { getDatabase } from "./database.js";
import { ApiError } from "../middleware/errorHandler.js";
import bcrypt from 'bcrypt';

export async function createUser({ username, password_hash, real_name, birthday, bio = "", profile_pic_url = null, is_admin = 0 }) {
  try {
    // 验证必填字段
    if (!username || !password_hash || !real_name || !birthday) {
      throw new ApiError(400, "VALIDATION_ERROR", "Username, password_hash, real_name and birthday are required");
    }
    
    const db = await getDatabase();
    const result = await db.run(
      `INSERT INTO users (username, password_hash, real_name, birthday, bio, profile_pic_url, is_admin)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      username, password_hash, real_name, birthday, bio, profile_pic_url, is_admin
    );
    return result.lastID;
  } catch (error) {
    console.error("Error creating user:", error);
    if (error.code === "VALIDATION_ERROR") {
      throw error;
    }
    // 处理唯一约束冲突（用户名重复）
    if (error.code === 'SQLITE_CONSTRAINT' && error.message.includes('UNIQUE')) {
      throw new ApiError(409, "CONFLICT", "Username already exists");
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to create user");
  }
}

export async function findUserByUsername(username) {
  try {
    if (!username) {
      throw new ApiError(400, "VALIDATION_ERROR", "Username is required");
    }
    
    const db = await getDatabase();
    return await db.get("SELECT * FROM users WHERE username = ?", username);
  } catch (error) {
    console.error("Error finding user by username:", error);
    if (error.code === "VALIDATION_ERROR") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to find user by username");
  }
}

export async function findUserById(userId) {
  try {
    if (!userId || isNaN(parseInt(userId))) {
      throw new ApiError(400, "VALIDATION_ERROR", "Valid user ID is required");
    }
    
    const db = await getDatabase();
    return await db.get("SELECT * FROM users WHERE user_id = ?", userId);
  } catch (error) {
    console.error("Error finding user by ID:", error);
    if (error.code === "VALIDATION_ERROR") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to find user by ID");
  }
}

export async function setUserProfilePicUrl(userId, relativeUrl) {
  try {
    if (!userId || isNaN(parseInt(userId))) {
      throw new ApiError(400, "VALIDATION_ERROR", "Valid user ID is required");
    }
    
    const db = await getDatabase();
    const result = await db.run("UPDATE users SET profile_pic_url = ? WHERE user_id = ?", relativeUrl, userId);
    
    if (result.changes === 0) {
      throw new ApiError(404, "NOT_FOUND", "User not found");
    }
  } catch (error) {
    console.error("Error setting user profile picture URL:", error);
    if (error.code === "VALIDATION_ERROR" || error.code === "NOT_FOUND") {
      throw error;
    }
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to update profile picture URL");
  }
}

/**
 * 获取所有用户列表（管理员功能）
 * 返回所有用户信息，排除密码哈希等敏感字段
 */
export async function getAllUsers() {
  const db = await getDatabase();
  try {
    const users = await db.all(
      `SELECT user_id, username, real_name, birthday, bio, profile_pic_url, is_admin 
       FROM users ORDER BY user_id ASC`
    );
    return users;
  } catch (error) {
    console.error("Error getting all users:", error);
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to get users");
  }
}

/**
 * 删除用户（管理员功能）
 * 接收参数 userId：要删除的用户ID
 * 由于数据库设置了级联删除，删除用户时会自动删除相关的文章、评论和点赞
 */
export async function deleteUser(userId) {
  const db = await getDatabase();
  
  // 检查用户是否存在
  const existingUser = await db.get("SELECT * FROM users WHERE user_id = ?", userId);
  if (!existingUser) {
    throw new ApiError(404, "NOT_FOUND", "User not found");
  }
  
  // 不允许删除管理员账户
  if (existingUser.is_admin === 1) {
    throw new ApiError(403, "FORBIDDEN", "Cannot delete admin user");
  }
  
  try {
    // 删除用户（会级联删除相关数据）
    await db.run("DELETE FROM users WHERE user_id = ?", userId);
    return { success: true, message: `User ${userId} deleted successfully` };
  } catch (error) {
    console.error("Error deleting user:", error);
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to delete user");
  }
}

/**
 * 更新用户个人信息
 * 接收参数：
 * - userId: 用户ID
 * - updateData: 包含要更新的字段对象，如 {real_name, birthday, bio}
 * 不允许更新用户名、密码等敏感字段
 */
export async function updateUserProfile(userId, updateData) {
  const db = await getDatabase();
  
  // 检查用户是否存在
  const existingUser = await db.get("SELECT * FROM users WHERE user_id = ?", userId);
  if (!existingUser) {
    throw new ApiError(404, "NOT_FOUND", "User not found");
  }
  
  // 过滤可更新的字段，排除敏感字段
  const allowedFields = ['real_name', 'birthday', 'bio'];
  const updateFields = {};
  
  allowedFields.forEach(field => {
    if (updateData[field] !== undefined) {
      updateFields[field] = updateData[field];
    }
  });
  
  // 如果没有需要更新的字段，直接返回成功
  if (Object.keys(updateFields).length === 0) {
    return { success: true, message: "No fields to update" };
  }
  
  // 构建SQL语句
  const fields = Object.keys(updateFields);
  const values = Object.values(updateFields);
  const setClause = fields.map(field => `${field} = ?`).join(', ');
  
  try {
    // 执行更新
    await db.run(
      `UPDATE users SET ${setClause} WHERE user_id = ?`,
      [...values, userId]
    );
    
    return { success: true, message: "Profile updated successfully" };
  } catch (error) {
    console.error("Error updating user profile:", error);
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to update profile");
  }
}

/**
 * 修改用户密码
 * 接收参数：
 * - userId: 用户ID
 * - currentPassword: 当前密码
 * - newPassword: 新密码
 */
export async function changePassword(userId, currentPassword, newPassword) {
  const db = await getDatabase();
  
  // 检查用户是否存在
  const user = await db.get("SELECT password_hash FROM users WHERE user_id = ?", userId);
  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "User not found");
  }
  
  // 验证当前密码
  const passwordMatch = await bcrypt.compare(currentPassword, user.password_hash);
  if (!passwordMatch) {
    throw new ApiError(401, "UNAUTHORIZED", "Current password is incorrect");
  }
  
  // 检查新密码长度
  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, "BAD_REQUEST", "New password must be at least 6 characters long");
  }
  
  try {
    // 生成新密码哈希
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    
    // 更新密码
    await db.run(
      "UPDATE users SET password_hash = ? WHERE user_id = ?",
      newPasswordHash, userId
    );
    
    return { success: true, message: "Password changed successfully" };
  } catch (error) {
    console.error("Error changing password:", error);
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to change password");
  }
}

/**
 * 用户自助删除账户
 * 接收参数：
 * - userId: 用户ID
 * - password: 用户密码（用于验证）
 * 注意：不允许用户自己删除管理员账户
 */
export async function selfDeleteAccount(userId, password) {
  const db = await getDatabase();
  
  // 检查用户是否存在
  const user = await db.get("SELECT * FROM users WHERE user_id = ?", userId);
  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "User not found");
  }
  
  // 不允许用户自己删除管理员账户
  if (user.is_admin === 1) {
    throw new ApiError(403, "FORBIDDEN", "Cannot delete admin account");
  }
  
  // 验证用户密码
  const passwordMatch = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatch) {
    throw new ApiError(401, "UNAUTHORIZED", "Password is incorrect");
  }
  
  try {
    // 删除用户（会级联删除相关数据）
    await db.run("DELETE FROM users WHERE user_id = ?", userId);
    return { success: true, message: "Account deleted successfully" };
  } catch (error) {
    console.error("Error deleting user account:", error);
    throw new ApiError(500, "INTERNAL_ERROR", "Failed to delete account");
  }
}
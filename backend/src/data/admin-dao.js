import { getDatabase } from "./database.js";

// 获取所有用户（不包含密码哈希）
export async function getAllUsers() {
  const db = await getDatabase();
  return db.all(`
    SELECT user_id, username, real_name, birthday, bio, profile_pic_url, is_admin
    FROM users
    ORDER BY user_id ASC
  `);
}

// 删除指定用户（返回受影响行数）
export async function deleteUserById(userId) {
  const db = await getDatabase();
  const result = await db.run("DELETE FROM users WHERE user_id = ?", userId);
  return result.changes; // 0 表示不存在该用户，>=1 表示删除成功
}
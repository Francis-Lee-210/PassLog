import { getDatabase } from "./database.js";

export async function createUser({ username, password_hash, real_name, birthday, bio = "", profile_pic_url = null, is_admin = 0 }) {
  const db = await getDatabase();
  const result = await db.run(
    `INSERT INTO users (username, password_hash, real_name, birthday, bio, profile_pic_url, is_admin)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    username, password_hash, real_name, birthday, bio, profile_pic_url, is_admin
  );
  return result.lastID;
}

export async function findUserByUsername(username) {
  const db = await getDatabase(); // 内部已处理打开与初始化
  return db.get("SELECT * FROM users WHERE username = ?", username);
}

export async function findUserById(userId) {
  const db = await getDatabase();
  return db.get("SELECT * FROM users WHERE user_id = ?", userId);
}

export async function setUserProfilePicUrl(userId, relativeUrl) {
  const db = await getDatabase();
  await db.run("UPDATE users SET profile_pic_url = ? WHERE user_id = ?", relativeUrl, userId);
}

// 更新用户个人资料
export async function updateUserProfile(userId, { real_name, birthday, bio }) {
  const db = await getDatabase();
  await db.run(
    `UPDATE users
     SET real_name = ?,
         birthday = ?,
         bio = ?
     WHERE user_id = ?`,
    real_name, birthday, bio, userId
  );

  // 返回更新后的用户信息
  return findUserById(userId);
}

// 删除用户及其所有关联数据（联级删除）
export async function deleteUser(userId) {
  const db = await getDatabase();

  try {
    // 开始事务
    await db.run('BEGIN TRANSACTION');

    // 1. 删除用户的所有收藏
    await db.run('DELETE FROM article_favorites WHERE user_id = ?', userId);

    // 2. 删除用户的所有通知（作为接收者）
    await db.run('DELETE FROM notifications WHERE recipient_id = ?', userId);

    // 3. 删除用户发送的通知（作为发送者）
    await db.run('DELETE FROM notifications WHERE sender_id = ?', userId);

    // 4. 删除用户的所有评论点赞
    await db.run('DELETE FROM comment_likes WHERE user_id = ?', userId);

    // 5. 删除用户的所有文章点赞
    await db.run('DELETE FROM article_likes WHERE user_id = ?', userId);

    // 6. 删除用户的所有评论
    await db.run('DELETE FROM comments WHERE user_id = ?', userId);

    // 7. 删除用户的所有文章（注意：这会触发外键联级删除文章的评论、点赞等）
    await db.run('DELETE FROM articles WHERE user_id = ?', userId);

    // 8. 最后删除用户本身
    await db.run('DELETE FROM users WHERE user_id = ?', userId);

    // 提交事务
    await db.run('COMMIT');

    return true;
  } catch (error) {
    // 回滚事务
    await db.run('ROLLBACK');
    throw error;
  }
}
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
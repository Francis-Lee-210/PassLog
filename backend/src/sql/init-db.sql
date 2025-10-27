-- 注释可能会导致执行失败，请根据需要删除。
-- Users 表（登录账号与基础资料）
DROP TABLE IF EXISTS users;

-- ① 建表：users（SQLite 语法）
CREATE TABLE IF NOT EXISTS users (
  user_id           INTEGER PRIMARY KEY AUTOINCREMENT,  -- 用户ID（主键，自增）
  username          TEXT    NOT NULL UNIQUE,            -- 用户名（唯一）
  password_hash     TEXT    NOT NULL,                   -- 密码哈希（bcrypt，内部已含盐）
  real_name         TEXT    NOT NULL,                   -- 用户真实姓名
  birthday          TEXT    NOT NULL,                   -- 生日（YYYY-MM-DD，文本存储）
  bio               TEXT,                               -- 个人简介
  profile_pic_url   TEXT,                               -- 头像图片URL
  is_admin          INTEGER NOT NULL DEFAULT 0          -- 是否管理员（1=是，0=否）
);

-- ② 插入演示数据（注意：password_hash 请换成真实的 bcrypt 结果）
-- 管理员密码：Admin-123
INSERT OR IGNORE INTO users (username, password_hash, real_name, birthday, is_admin, bio, profile_pic_url)
VALUES
  ('Admin', '$2b$10$ZNC0Jsrp.uo0q/PCeo9xlOeo198OprbL4A4nzO0Eq1eJcylKc0a26', 'Admin', '2002-02-02', 1, 'Blog admin', NULL),
  ('user1', '$2b$10$ZNC0Jsrp.uo0q/PCeo9xlOeo198OprbL4A4nzO0Eq1eJcylKc0a26', 'user1', '2002-02-02', 0, 'Blog user1', NULL),
  ('user2', '$2b$10$ZNC0Jsrp.uo0q/PCeo9xlOeo198OprbL4A4nzO0Eq1eJcylKc0a26', 'user2', '2002-02-02', 0, 'Blog user2', NULL);
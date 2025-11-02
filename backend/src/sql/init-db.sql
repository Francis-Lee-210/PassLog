DROP TABLE IF EXISTS article_likes;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS notifications;

CREATE TABLE users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  real_name TEXT NOT NULL,
  birthday TEXT NOT NULL,
  bio TEXT,
  profile_pic_url TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO users (username, password_hash, real_name, birthday, is_admin, bio, profile_pic_url)
VALUES
  ('Admin', '$2b$10$ZNC0Jsrp.uo0q/PCeo9xlOeo198OprbL4A4nzO0Eq1eJcylKc0a26', 'Admin', '2002-02-02', 1, 'Blog admin', NULL),
  ('user1', '$2b$10$ZNC0Jsrp.uo0q/PCeo9xlOeo198OprbL4A4nzO0Eq1eJcylKc0a26', 'user1', '2002-02-02', 0, 'Blog user1', NULL),
  ('user2', '$2b$10$ZNC0Jsrp.uo0q/PCeo9xlOeo198OprbL4A4nzO0Eq1eJcylKc0a26', 'user2', '2002-02-02', 0, 'Blog user2', NULL);

CREATE TABLE IF NOT EXISTS articles (
  article_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  header_image TEXT,
  likes INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  is_draft INTEGER DEFAULT 0  -- 添加草稿字段
);

INSERT OR IGNORE INTO articles (user_id, title, content, header_image)
VALUES
  (1, 'Article 1', 'Content 1', NULL),
  (1, 'Article 2', 'Content 2', NULL),
  (2, 'Article 3', 'Content 3', NULL),
  (3, 'Article 4', 'Content 4', NULL);

CREATE TABLE article_likes (
  like_id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER,
  user_id INTEGER,
  liked_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (article_id) REFERENCES articles(article_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE(article_id, user_id)
);

INSERT OR IGNORE INTO article_likes (article_id, user_id)
VALUES
  (1, 2),
  (2, 3),
  (3, 2);

CREATE TABLE comments (
  comment_id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  parent_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (article_id) REFERENCES articles(article_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (parent_id) REFERENCES comments(comment_id) ON DELETE CASCADE
);

INSERT OR IGNORE INTO comments (content, user_id, article_id, parent_id)
VALUES
  ('Great article! Thanks for sharing.', 2, 1, NULL),
  ('I agree with this point.', 3, 1, 1),
  ('Looking forward to more content.', 1, 2, NULL),
  ('This is very helpful.', 3, 2, NULL);
  
CREATE TABLE notifications (
  notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipient_id INTEGER NOT NULL,
  sender_id INTEGER,
  type TEXT NOT NULL,
  content TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  related_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (recipient_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 新功能数据表结构

-- 2. 标签表 (tags)
CREATE TABLE IF NOT EXISTS tags (
  tag_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,                                                  -- 标签名称
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tag_name (name)
);

-- 3. 文章标签关联表 (article_tags)
CREATE TABLE IF NOT EXISTS article_tags (
  article_id INTEGER NOT NULL REFERENCES articles(article_id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(tag_id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_id),
  INDEX idx_article (article_id),
  INDEX idx_tag (tag_id)
);

-- 4. 文章收藏表 (article_favorites)
CREATE TABLE IF NOT EXISTS article_favorites (
  favorite_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  article_id INTEGER NOT NULL REFERENCES articles(article_id) ON DELETE CASCADE,
  favorited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, article_id),
  INDEX idx_user (user_id),
  INDEX idx_article (article_id)
);

-- 插入一些示例标签数据
INSERT OR IGNORE INTO tags (name) VALUES
  ('JavaScript'),
  ('Web开发'),
  ('前端'),
  ('后端'),
  ('数据库'),
  ('React'),
  ('Node.js'),
  ('Vue.js'),
  ('Python'),
  ('Java');

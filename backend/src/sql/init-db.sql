-- TODO Replace this SQL initialization script with an init script for your own database schema.

-- DROP TABLE IF EXISTS Messages;


DROP TABLE IF EXISTS article_likes;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS articles;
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


--②建表：articles
CREATE TABLE articles (
  article_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  header_image TEXT,
  likes INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 文章点赞表
CREATE TABLE article_likes (
  user_id     INTEGER NOT NULL,
  article_id  INTEGER NOT NULL,
  liked_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, article_id),
  FOREIGN KEY (user_id)    REFERENCES users(user_id)    ON DELETE CASCADE,
  FOREIGN KEY (article_id) REFERENCES articles(article_id) ON DELETE CASCADE
);

--评论表
CREATE TABLE comments (
  comment_id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL,
  user_id    INTEGER NOT NULL,
  content    TEXT NOT NULL,
  parent_id  INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (article_id) REFERENCES articles(article_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(user_id)    ON DELETE CASCADE,
  FOREIGN KEY (parent_id)  REFERENCES comments(comment_id) ON DELETE CASCADE
);



--  插入演示数据（密码：admin123 和 alice123）
INSERT OR IGNORE INTO users (username, password_hash, real_name, birthday, is_admin, bio, profile_pic_url)
VALUES
  ('admin', '$2b$10$55ryVhGW5Uzq.nB.BFt1ROBNEsaOqtEtGkr6DVtXfxSWdVfBzCTqm', '系统管理员', '1990-01-01', 1, '系统管理员', NULL),
  ('alice', '$2b$10$RSy3hlFa1f9M7JB7LR7CbefWUgrhzEVdVdHVtcxvO6CZwF6QjqQHi', 'Alice Chen', '1995-05-15', 0, '演示用户', NULL);

  
--  articles 表：每个用户一篇文章
INSERT INTO articles (user_id, title, content, header_image)
VALUES
(1, 'Exploring the Future of AI', 'Artificial Intelligence is transforming industries around the world...', 'uploads/ai_header.jpg'),
(2, 'My Journey Through New Zealand', 'New Zealand is one of the most beautiful countries I have ever visited...', 'uploads/nz_header.jpg');

--  article_likes 表：用户点赞文章
INSERT INTO article_likes (user_id, article_id)
VALUES
(1, 2),  -- Alice 点赞 Bob 的文章
(2, 1);  -- Bob 点赞 Alice 的文章


--  comments 表：评论 + 回复示例
INSERT INTO comments (article_id, user_id, content)
VALUES
(1, 2, 'Great article! I totally agree with your point on automation.'),  -- Bob 评论 Alice 的文章
(2, 1, 'Thanks for sharing your trip! New Zealand sounds amazing.');      -- Alice 评论 Bob 的文章

-- 回复评论（parent_id）
INSERT INTO comments (article_id, user_id, content, parent_id)
VALUES
(1, 1, 'Thanks, Bob! Glad you liked it!', 1),  -- Alice 回复 Bob 的评论
(2, 2, 'It really is! You should visit someday.', 2); -- Bob 回复 Alice 的评论
-- TODO Replace this SQL initialization script with an init script for your own database schema.

DROP TABLE IF EXISTS users;

CREATE TABLE IF NOT EXISTS users (
  user_id           INTEGER PRIMARY KEY AUTOINCREMENT,  -- 用户ID（主键，自增）
  username          TEXT    NOT NULL UNIQUE,            -- 用户名（唯一）
  password_hash     TEXT    NOT NULL,                   -- 密码哈希（bcrypt，内部已含盐）
  birthday          TEXT,                               -- 生日（YYYY-MM-DD，文本存储）
  bio               TEXT,                               -- 个人简介
  profile_pic_url   TEXT,                               -- 头像图片URL
  is_admin          INTEGER NOT NULL DEFAULT 0,         -- 是否管理员（1=是，0=否）
  created_at        TEXT    NOT NULL DEFAULT (datetime('now'))  -- 创建时间（UTC）
);

INSERT OR IGNORE INTO users (username, password_hash, is_admin, bio, birthday, profile_pic_url)
VALUES
  ('admin', 'REPLACE_WITH_BCRYPT_HASH_ADMIN', 1, 'admin', '1990-01-01', NULL),
  ('alice', 'REPLACE_WITH_BCRYPT_HASH_ALICE', 0, 'user1',  '1995-05-05', NULL),
  ('bob', 'REPLACE_WITH_BCRYPT_HASH_BOB', 0, 'user2',  '1998-10-10', NULL);

CREATE TABLE articles (
  article_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  header_image TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE article_likes (
  like_id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER REFERENCES articles(article_id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE(article_id, user_id)
);

INSERT INTO articles (user_id, title, content, header_image)
VALUES
  (1, 'Article 1', 'Content 1', NULL),
  (1, 'Article 2', 'Content 2', NULL),
  (2, 'Article 3', 'Content 3', NULL),
  (3, 'Article 4', 'Content 4', NULL);

INSERT INTO article_likes (article_id, user_id)
VALUES
  (1, 2),
  (2, 3),
  (3, 2);

-- Drop existing tables
DROP TABLE IF EXISTS comments;

-- Create comment table with nested structure support
-- ON DELETE CASCADE ： 自动删除关联的子表数据
CREATE TABLE comments (
    comment_id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    article_id INTEGER REFERENCES articles(article_id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES comments(comment_id) ON DELETE CASCADE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO comments (content, user_id, article_id, parent_id)
VALUES
  ('Great article! Thanks for sharing.', 2, 1, NULL),
  ('I agree with this point.', 3, 1, 1),
  ('Looking forward to more content.', 1, 2, NULL),
  ('This is very helpful.', 3, 2, NULL);

-- Drop existing tables
DROP TABLE IF EXISTS comment_likes;

-- UNIQUE :确保表中不会出现相同的comment_id和user_id组合（即一个用户（user_id）对同一条评论（comment_id）只能点赞一次，再次点赞数据库会拒绝这个操作）
CREATE TABLE comment_likes (
  comment_like_id INTEGER PRIMARY KEY AUTOINCREMENT,
  comment_id INTEGER REFERENCES comments(comment_id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(comment_id, user_id)
);

INSERT INTO comment_likes (comment_id, user_id)
VALUES
  (1, 2),
  (2, 3),
  (3, 1),
  (4, 3);


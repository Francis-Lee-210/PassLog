DROP TABLE IF EXISTS article_likes;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS tags;
DROP TABLE IF EXISTS article_tags;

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

CREATE TABLE articles (
  article_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  header_image TEXT,
  likes INTEGER DEFAULT 0,
  is_draft INTEGER NOT NULL DEFAULT 0, 
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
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

DROP TABLE IF EXISTS comment_likes;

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

CREATE TABLE tags (
  tag_id INTEGER PRIMARY KEY AUTOINCREMENT,
  tag_name TEXT NOT NULL,
  user_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_tag_name_ci_unique
  ON tags (lower(trim(tag_name)));


CREATE TABLE article_tags (
  article_tag_id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (article_id) REFERENCES articles(article_id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(tag_id) ON DELETE CASCADE,
  UNIQUE(article_id, tag_id)
);

INSERT OR IGNORE INTO tags (tag_name)
VALUES
  ('News'),
  ('Review'),
  ('Introduction'),
  ('Recommendation'),
  ('Single'),
  ('Album'),
  ('Singer'),
  ('Live'),
  ('EP'),
  ('Events'),
  ('Rock'),
  ('Hip-Hop'),
  ('Country'),
  ('R&B'),
  ('Electronic'),
  ('Pop'),
  ('Classical'),
  ('Experimental'),
  ('Metal');

INSERT OR IGNORE INTO article_tags (article_id, tag_id)
VALUES
  (1, 1),
  (1, 2),
  (2, 2),
  (2, 3),
  (2, 6),
  (3, 5),
  (3, 4),
  (4, 8);


CREATE TABLE IF NOT EXISTS article_favorites (
  favorite_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  article_id INTEGER NOT NULL REFERENCES articles(article_id) ON DELETE CASCADE,
  favorited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, article_id)
);
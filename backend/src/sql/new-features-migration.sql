-- 新功能数据表结构

-- 1. 消息通知表 (notifications)
CREATE TABLE IF NOT EXISTS notifications (
  notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipient_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,  -- 接收者ID
  sender_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,              -- 发送者ID
  type TEXT NOT NULL,                                                         -- 通知类型: 'article_like', 'article_comment', 'comment_like', 'comment_reply'
  content TEXT NOT NULL,                                                      -- 通知内容
  is_read INTEGER NOT NULL DEFAULT 0,                                         -- 是否已读: 0-未读, 1-已读
  related_id INTEGER,                                                         -- 相关资源ID(文章ID或评论ID)
  created_at DATETIME DEFAULT datetime('now', 'localtime'),
  INDEX idx_recipient_read (recipient_id, is_read),
  INDEX idx_created_at (created_at)
);

-- 2. 标签表 (tags)
CREATE TABLE IF NOT EXISTS tags (
  tag_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,                                                  -- 标签名称
  created_at DATETIME DEFAULT datetime('now', 'localtime'),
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
  favorited_at DATETIME DEFAULT datetime('now', 'localtime'),
  UNIQUE(user_id, article_id),
  INDEX idx_user (user_id),
  INDEX idx_article (article_id)
);

-- 5. 为文章表添加草稿字段 (需要更新现有表)
ALTER TABLE articles ADD COLUMN IF NOT EXISTS is_draft INTEGER DEFAULT 0;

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
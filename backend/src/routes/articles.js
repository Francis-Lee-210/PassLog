// backend/src/routes/articles.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { getDatabase } from "../data/database.js";
import { authRequired } from "../middleware/auth.js";


const router = express.Router();

// === 文件上传配置 ===
const uploadDir = "uploads";
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const unique = Date.now() + "-" + Math.random().toString(36).slice(2, 8);
        const ext = path.extname(file.originalname);
        cb(null, unique + ext);
    }
});
const upload = multer({ storage });

// === 路由部分 ===

// 获取所有文章（可搜索、排序）
router.get("/", async (req, res) => {
    const db = await getDatabase();
    const q = req.query.q;
    const sortBy = req.query.sortBy;
    const my = req.query.my === "true";
    const userId = req.query.user_id ? Number(req.query.user_id) : null;

    let sql = `
   SELECT a.*, u.username, u.profile_pic_url, a.likes
    FROM articles a 
    JOIN users u ON a.user_id = u.user_id
  `;
    const params = [];

    if (q) {
        sql += ` WHERE (a.title LIKE ? OR a.content LIKE ?)`;
        params.push(`%${q}%`, `%${q}%`);
    }

    if (my && userId) {
        if (!q) sql += " WHERE ";
        else sql += " AND ";
        sql += " a.user_id = ? ";
        params.push(userId);
    }

    if (sortBy === "title") sql += " ORDER BY a.title COLLATE NOCASE ASC";
    else if (sortBy === "username") sql += " ORDER BY u.username COLLATE NOCASE ASC";
    else sql += " ORDER BY a.created_at DESC";

    try {
        const rows = await db.all(sql, params);
        res.json(rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Server error" });
    }
});

// 获取单篇文章（含点赞数 & 当前用户点赞状态）
router.get("/:id", async (req, res) => {
    const db = await getDatabase();
    const id = Number(req.params.id);
    const article = await db.get(
        "SELECT a.*, u.username, u.profile_pic_url, a.likes FROM articles a JOIN users u ON a.user_id = u.user_id WHERE a.article_id = ?",
        [id]
    );
    if (!article) return res.status(404).json({ error: "Not found" });

    const likes = await countLikes(db, id);
    let liked = false;
    if (req.user) {                                      // 登录了才查
        const lk = await db.get(
            "SELECT 1 FROM article_likes WHERE article_id = ? AND user_id = ?",
            [id, req.user.user_id]
        );
        liked = !!lk;
    }
    res.json({ ...article, likes, liked });
});

// 新增文章（需登录）
router.post("/", authRequired, upload.single("header_image"), async (req, res) => {
    const db = await getDatabase();
    const { title, content } = req.body;
    const userId = req.user.user_id;
    const header_image = req.file ? `/uploads/${req.file.filename}` : null;

    if (!title || !content) return res.status(400).json({ error: "Title and content required" });

    const result = await db.run(
        "INSERT INTO articles (user_id, title, content, header_image) VALUES (?, ?, ?, ?)",
        [userId, title, content, header_image]
    );
    res.status(201).json({ message: "Article created", id: result.lastID });
});

// 更新文章
router.put("/:id", authRequired, upload.single("header_image"), async (req, res) => {
    const db = await getDatabase();
    const id = Number(req.params.id);
    const userId = req.user.user_id;
    const { title, content } = req.body;
    const existing = await db.get("SELECT * FROM articles WHERE article_id = ?", [id]);
    if (!existing) return res.status(404).json({ error: "Not found" });
    if (existing.user_id !== userId) return res.status(403).json({ error: "Forbidden" });

    const header_image = req.file ? `/uploads/${req.file.filename}` : existing.header_image;
    await db.run(
        "UPDATE articles SET title=?, content=?, header_image=?, updated_at=datetime('now') WHERE article_id=?",
        [title, content, header_image, id]
    );
    res.json({ message: "Article updated" });
});

// 删除文章
router.delete("/:id", authRequired, async (req, res) => {
    const db = await getDatabase();
    const id = Number(req.params.id);
    const userId = req.user.user_id;
    const existing = await db.get("SELECT * FROM articles WHERE article_id = ?", [id]);
    if (!existing) return res.status(404).json({ error: "Not found" });
    if (existing.user_id !== userId) return res.status(403).json({ error: "Forbidden" });
    await db.run("DELETE FROM articles WHERE article_id = ?", [id]);
    res.status(204).end();
});



// 这里就能通过 req.user.user_id 拿到当前登录用户的 ID
router.post("/", authRequired, async (req, res) => {

});

/* ===================== 点赞 / 取消点赞 ===================== */

router.post("/:id/like", authRequired, async (req, res) => {
    const db = await getDatabase();
    const articleId = Number(req.params.id);
    const userId = req.user.user_id;

    const existing = await db.get(
        "SELECT * FROM article_likes WHERE user_id = ? AND article_id = ?",
        [userId, articleId]
    );

    if (existing) {
        await db.run("DELETE FROM article_likes WHERE user_id = ? AND article_id = ?", [userId, articleId]);
        await db.run("UPDATE articles SET likes = likes - 1 WHERE article_id = ?", [articleId]);
        res.json({ liked: false });
    } else {
        await db.run("INSERT INTO article_likes (user_id, article_id) VALUES (?, ?)", [userId, articleId]);
        await db.run("UPDATE articles SET likes = likes + 1 WHERE article_id = ?", [articleId]);
        res.json({ liked: true });
    }
});

/* ===================== 当前用户是否已点赞 ===================== */
router.get("/:id/like", authRequired, async (req, res) => {
    const db = await getDatabase();
    const userId = req.user.user_id;
    const articleId = Number(req.params.id);

    const row = await db.get(
        "SELECT 1 FROM article_likes WHERE user_id = ? AND article_id = ?",
        [userId, articleId]
    );
    const likes = await countLikes(db, articleId);
    res.json({ liked: !!row, likes });
});

/* ===================== 工具函数：统计点赞数 ===================== */
async function countLikes(db, articleId) {
    const { count } = await db.get("SELECT COUNT(*) as count FROM article_likes WHERE article_id = ?", [articleId]);
    return count;
}





export default router;
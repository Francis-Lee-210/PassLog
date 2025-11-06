import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import * as articlesDao from "../../data/articles-dao.js";
import { authRequired } from "../../middleware/auth.js";

const router = express.Router();

// === 文件上传配置 ===
const uploadDir = "uploads/covers";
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


/**
 * GET /api/articles
 * 获取所有文章（支持搜索、排序、个人文章筛选、作者筛选和分页）
 */
router.get("/", async (req, res) => {
    try {
        const { q, sortBy, my, author_id, limit, offset } = req.query;
        const userId = req.user?.id || null; // 使用req.user.id匹配JWT载荷中的用户ID字段

        const articles = await articlesDao.getArticles({
            q,
            sortBy,
            my: my === "true",
            userId,
            author_id: author_id ? parseInt(author_id) : null,
            limit: limit ? parseInt(limit) : 100, // 默认获取100篇文章
            offset: offset ? parseInt(offset) : 0
        });

        res.json(articles);
    } catch (err) {
        console.error("Error fetching articles:", err);
        res.status(500).json({ error: "Failed to fetch articles" });
    }
});

/**
 * GET /api/articles/:id
 * 获取单篇文章（含点赞数 & 当前用户点赞状态）
 */
router.get("/:id", async (req, res) => {
    try {
        const articleId = req.params.id;
        if (!articleId) {
            return res.status(400).json({ error: "Missing articleId parameter" });
        }

        const article = await articlesDao.getArticleById(articleId);
        if (!article) {
            return res.status(404).json({ error: "Article not found" });
        }

        let liked = false;
        if (req.user) {
            liked = await articlesDao.isArticleLiked(articleId, req.user.id); // 使用req.user.id匹配JWT载荷中的用户ID字段
        }

        res.json({ ...article, liked });
    } catch (err) {
        console.error("Error fetching article:", err);
        res.status(500).json({ error: "Failed to fetch article" });
    }
});

/**
 * POST /api/articles
 * 创建新文章（需登录）
 */
router.post("/", authRequired, upload.single("header_image"), async (req, res) => {
    try {
        const { title, content } = req.body;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
        const header_image = req.file ? `/uploads/covers/${req.file.filename}` : null;

        if (!title || !content) {
            return res.status(400).json({ error: "Title and content are required" });
        }

        const newArticle = await articlesDao.createArticle({
            title,
            content,
            user_id,
            header_image
        });

        res.status(201).json({ message: "Article created successfully", article: newArticle });
    } catch (err) {
        console.error("Error creating article:", err);
        res.status(500).json({ error: "Failed to create article" });
    }
});

/**
 * PUT /api/articles/:id
 * 更新文章（需登录，仅作者可编辑）
 */
router.put("/:id", authRequired, upload.single("header_image"), async (req, res) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
        const { title, content } = req.body;
        const header_image = req.file ? `/uploads/covers/${req.file.filename}` : req.body.header_image;

        if (!title || !content) {
            return res.status(400).json({ error: "Title and content are required" });
        }

        const updatedArticle = await articlesDao.updateArticle(articleId, user_id, {
            title,
            content,
            header_image
        });

        res.json({ message: "Article updated successfully", article: updatedArticle });
    } catch (err) {
        console.error("Error updating article:", err);
        if (err.message === "Article not found") {
            res.status(404).json({ error: "Article not found" });
        } else if (err.message === "Forbidden") {
            res.status(403).json({ error: "Not authorized to edit this article" });
        } else {
            res.status(500).json({ error: "Failed to update article" });
        }
    }
});

/**
 * DELETE /api/articles/:id
 * 删除文章（需登录，作者或管理员可删除）
 */
router.delete("/:id", authRequired, async (req, res) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
        const isAdmin = req.user.isAdmin; // 从JWT载荷中获取管理员权限信息

        await articlesDao.deleteArticle(articleId, user_id, isAdmin);
        res.json({ message: "Article deleted successfully" });
    } catch (err) {
        console.error("Error deleting article:", err);
        if (err.message === "Article not found") {
            res.status(404).json({ error: "Article not found" });
        } else if (err.message === "Forbidden") {
            res.status(403).json({ error: "Not authorized to delete this article" });
        } else {
            res.status(500).json({ error: "Failed to delete article" });
        }
    }
});




/**
 * POST /api/articles/:id/like
 * 点赞文章（需登录）
 */
router.post("/:id/like", authRequired, async (req, res) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段

        const result = await articlesDao.toggleArticleLike(articleId, user_id);
        res.json({ message: "Like toggled successfully", ...result });
    } catch (err) {
        console.error("Error toggling article like:", err);
        res.status(500).json({ error: "Failed to toggle article like" });
    }
});

/**
 * GET /api/articles/:id/like
 * 获取文章点赞状态（需登录）
 */
router.get("/:id/like", authRequired, async (req, res) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段

        const likeInfo = await articlesDao.getArticleLikeInfo(articleId, user_id);
        res.json(likeInfo);
    } catch (err) {
        console.error("Error getting article like info:", err);
        res.status(500).json({ error: "Failed to get article like info" });
    }
});





export default router;
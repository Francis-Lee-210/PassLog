import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import * as articlesDao from "../../data/articles-dao.js";
import { authRequired } from "../../middleware/auth.js";
import { ApiError, createNotFoundError, createForbiddenError } from "../../middleware/errorHandler.js";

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


/**
 * GET /api/articles
 * 获取所有文章（支持搜索、排序、个人文章筛选）
 */
router.get("/", async (req, res, next) => {
    try {
        const { q, sortBy, my } = req.query;
        const userId = req.user?.id || null; // 获取用户ID，如果未登录则为null

        // 当请求个人文章时，需要验证用户是否登录
        if (my === "true" && !userId) {
            throw new ApiError(401, "UNAUTHORIZED", "Login required");
        }

        const articles = await articlesDao.getArticles({
            q,
            sortBy,
            my: my === "true",
            userId
        });

        res.json({ code: "SUCCESS", articles });
    } catch (err) {
        console.error("Error fetching articles:", err);
        next(err);
    }
});

/**
 * GET /api/articles/:id
 * 获取单篇文章（含点赞数 & 当前用户点赞状态）
 */
router.get("/:id", async (req, res, next) => {
    try {
        const articleId = req.params.id;
        if (!articleId) {
            throw new ApiError(400, "VALIDATION_ERROR", "Missing articleId parameter");
        }

        const article = await articlesDao.getArticleById(articleId);
        if (!article) {
            throw new ApiError(404, "NOT_FOUND", "Article not found");
        }

        const likes = await articlesDao.countArticleLikes(articleId);
        let liked = false;
        if (req.user) {
            liked = await articlesDao.isArticleLiked(articleId, req.user.id); // 从JWT载荷中获取用户ID
        }

        res.json({ code: "SUCCESS", article: { ...article, likes, liked } });
    } catch (err) {
        console.error("Error fetching article:", err);
        next(err);
    }
});

/**
 * POST /api/articles
 * 创建新文章（需登录）
 */
router.post("/", authRequired, upload.single("header_image"), async (req, res, next) => {
    try {
        const { title, content } = req.body;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
        const header_image = req.file ? `/uploads/${req.file.filename}` : null;

        if (!title || !content) {
            throw new ApiError(400, "VALIDATION_ERROR", "Title and content are required");
        }

        const newArticle = await articlesDao.createArticle({
            title,
            content,
            user_id,
            header_image
        });

        res.status(201).json({ code: "SUCCESS", message: "Article created successfully", article: newArticle });
    } catch (err) {
        console.error("Error creating article:", err);
        next(err);
    }
});

/**
 * PUT /api/articles/:id
 * 更新文章（需登录，仅作者可编辑）
 */
router.put("/:id", authRequired, upload.single("header_image"), async (req, res, next) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
        const { title, content } = req.body;
        const header_image = req.file ? `/uploads/${req.file.filename}` : req.body.header_image;

        if (!title || !content) {
            throw new ApiError(400, "VALIDATION_ERROR", "Title and content are required");
        }

        const updatedArticle = await articlesDao.updateArticle(articleId, user_id, {
            title,
            content,
            header_image
        });

        res.json({ code: "SUCCESS", message: "Article updated successfully", article: updatedArticle });
    } catch (err) {
        console.error("Error updating article:", err);
        if (err.message === "Article not found") {
            next(createNotFoundError("Article not found"));
        } else if (err.message === "Forbidden") {
            next(createForbiddenError("Not authorized to edit this article"));
        } else {
            next(err);
        }
    }
});

/**
 * DELETE /api/articles/:id
 * 删除文章（需登录，作者或管理员可删除）
 */
router.delete("/:id", authRequired, async (req, res, next) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段
        const isAdmin = req.user.isAdmin; // 从JWT载荷中获取管理员权限信息

        await articlesDao.deleteArticle(articleId, user_id, isAdmin);
        res.json({ code: "SUCCESS", message: "Article deleted successfully" });
    } catch (err) {
        console.error("Error deleting article:", err);
        if (err.message === "Article not found") {
            next(createNotFoundError("Article not found"));
        } else if (err.message === "Forbidden") {
            next(createForbiddenError("Not authorized to delete this article"));
        } else {
            next(err);
        }
    }
});




/**
 * POST /api/articles/:id/likes
 * 点赞文章（需登录）
 */
router.post("/:id/likes", authRequired, async (req, res, next) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段

        const result = await articlesDao.toggleArticleLike(articleId, user_id);
        res.json({ code: "SUCCESS", message: "Like toggled successfully", ...result });
    } catch (err) {
        console.error("Error toggling article like:", err);
        next(err);
    }
});

/**
 * GET /api/articles/:id/likes
 * 获取文章点赞状态（需登录）
 */
router.get("/:id/likes", authRequired, async (req, res, next) => {
    try {
        const articleId = req.params.id;
        const user_id = req.user.id; // 使用req.user.id匹配JWT载荷中的用户ID字段

        const likeInfo = await articlesDao.getArticleLikeInfo(articleId, user_id);
        res.json({ code: "SUCCESS", ...likeInfo });
    } catch (err) {
        console.error("Error getting article like info:", err);
        next(err);
    }
});





export default router;

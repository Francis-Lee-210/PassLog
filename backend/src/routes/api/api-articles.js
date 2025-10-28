import express from "express";
import * as articlesDao from "../../data/articles-dao.js";

const router = express.Router();

// === 文件上传配置 ===
// const uploadDir = "uploads";
// if (!fs.existsSync(uploadDir)) {
//     fs.mkdirSync(uploadDir, { recursive: true });
// }

// const storage = multer.diskStorage({
//     destination: (req, file, cb) => cb(null, uploadDir),
//     filename: (req, file, cb) => {
//         const unique = Date.now() + "-" + Math.random().toString(36).slice(2, 8);
//         const ext = path.extname(file.originalname);
//         cb(null, unique + ext);
//     }
// });
// const upload = multer({ storage });

/**
 * GET /api/articles
 * Get all articles
 */
// router.get("/", async (req, res) => {
//   try {
//     const articles = await articlesDao.getAllArticles();
//     res.json(articles);
//   } catch (error) {
//     console.error("Error fetching articles:", error);
//     res.status(500).json({ error: "Internal server error" });
//   }
// });
router.get("/", async (req, res) => {
    try {
        const { q, sortBy, my } = req.query;
        const userId = req.user?.user_id || null;

        const articles = await articlesDao.getArticles({
            q,
            sortBy,
            my: my === "true",
            userId
        });

        res.json(articles);
    } catch (err) {
        console.error("Error fetching articles:", err);
        res.status(500).json({ error: "Failed to fetch articles" });
    }
});

/**
 * GET /api/articles/:articleId
 * Get a specific article by ID
 */
router.get("/:articleId", async (req, res) => {
  try {
    const articleId = Number(req.params.articleId);
    if (!Number.isInteger(articleId)) {
      return res.status(400).json({ error: "Invalid article ID" });
    }

    const article = await articlesDao.getArticleById(articleId);
    if (!article) {
      return res.status(404).json({ error: "Article not found" });
    }

     // 同时返回点赞总数和当前用户是否已点赞
    const userId = req.user?.user_id ?? null;
    const { liked, likes } = await articlesDao.getArticleLikeInfo(articleId, userId);

    return res.json({ ...article, likes, liked });

    //res.json(article);
  } catch (error) {
    console.error("Error fetching article:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;




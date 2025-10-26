import express from "express";
import * as articlesDao from "../../data/articles-dao.js";

const router = express.Router();

/**
 * GET /api/articles
 * Get all articles
 */
router.get("/", async (req, res) => {
  try {
    const articles = await articlesDao.getAllArticles();
    res.json(articles);
  } catch (error) {
    console.error("Error fetching articles:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /api/articles/:articleId
 * Get a specific article by ID
 */
router.get("/:articleId", async (req, res) => {
  try {
    const articleId = parseInt(req.params.articleId);
    
    if (isNaN(articleId)) {
      return res.status(400).json({ error: "Invalid article ID" });
    }

    const article = await articlesDao.getArticleById(articleId);
    if (!article) {
      return res.status(404).json({ error: "Article not found" });
    }

    res.json(article);
  } catch (error) {
    console.error("Error fetching article:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;




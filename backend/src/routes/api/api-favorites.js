import express from "express";
import * as favoritesDao from "../../data/favorites-dao.js";
import { authRequired } from "../../middleware/auth.js";

const router = express.Router();

/**
 * POST /api/favorites/articles/:id
 * 收藏文章
 * @param {number} params.id - 文章ID
 * @returns {object} { message: string, favoriteId: number }
 */
router.post("/articles/:id", authRequired, async (req, res) => {
  try {
    const articleId = req.params.id;
    const userId = req.user.id;
    
    const result = await favoritesDao.addFavorite(userId, articleId);
    res.status(201).json(result);
  } catch (error) {
    console.error("Error adding favorite:", error);
    res.status(400).json({ error: error.message || "Failed to add favorite" });
  }
});

/**
 * DELETE /api/favorites/articles/:id
 * 取消收藏文章
 * @param {number} params.id - 文章ID
 * @returns {object} { message: string }
 */
router.delete("/articles/:id", authRequired, async (req, res) => {
  try {
    const articleId = req.params.id;
    const userId = req.user.id;
    
    const result = await favoritesDao.removeFavorite(userId, articleId);
    res.json(result);
  } catch (error) {
    console.error("Error removing favorite:", error);
    res.status(400).json({ error: error.message || "Failed to remove favorite" });
  }
});

/**
 * GET /api/favorites/articles/:id/status
 * 检查文章收藏状态
 * @param {number} params.id - 文章ID
 * @returns {object} { favorited: boolean }
 */
router.get("/articles/:id/status", authRequired, async (req, res) => {
  try {
    const articleId = req.params.id;
    const userId = req.user.id;
    
    const favorited = await favoritesDao.isArticleFavorited(userId, articleId);
    res.json({ favorited });
  } catch (error) {
    console.error("Error checking favorite status:", error);
    res.status(500).json({ error: error.message || "Failed to check favorite status" });
  }
});

/**
 * GET /api/favorites/my
 * 获取当前用户的收藏列表
 * @param {string} query.sortBy - 排序方式
 * @param {string} query.limit - 每页数量
 * @param {string} query.offset - 偏移量
 * @returns {Array} 收藏文章列表
 */
router.get("/my", authRequired, async (req, res) => {
  try {
    const { sortBy, limit, offset } = req.query;
    const userId = req.user.id;
    
    const favorites = await favoritesDao.getUserFavorites(userId, {
      sortBy,
      limit: parseInt(limit) || 10,
      offset: parseInt(offset) || 0
    });
    
    res.json(favorites);
  } catch (error) {
    console.error("Error fetching user favorites:", error);
    res.status(500).json({ error: error.message || "Failed to fetch favorites" });
  }
});

/**
 * GET /api/articles/:id/favorites/count
 * 获取文章的收藏数量
 * @param {number} params.id - 文章ID
 * @returns {object} { count: number }
 */
router.get("/articles/:id/count", async (req, res) => {
  try {
    const articleId = req.params.id;
    const count = await favoritesDao.getArticleFavoriteCount(articleId);
    
    res.json({ count });
  } catch (error) {
    console.error("Error getting favorite count:", error);
    res.status(500).json({ error: error.message || "Failed to get favorite count" });
  }
});

export default router;
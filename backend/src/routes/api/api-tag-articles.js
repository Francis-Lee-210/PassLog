import express from "express";
import * as tagsDao from "../../data/tags-dao.js";
import { authRequired } from "../../middleware/auth.js";

const router = express.Router();


/**
 * GET /api/articles/:id/tags
 * 获取文章的所有标签
 * @param {number} params.id - 文章ID
 * @returns {Array} 标签列表
 */
router.get("/:id/tags", async (req, res) => {
  try {
    const articleId = req.params.id;
    const tags = await tagsDao.getArticleTags(articleId);
    res.json(tags);
  } catch (error) {
    console.error("Error fetching article tags:", error);
    res.status(500).json({ error: error.message || "Failed to fetch article tags" });
  }
});

/**
 * POST /api/:id/tags
 * 为文章添加标签（需要登录且是文章作者）
 * @param {number} params.id - 文章ID
 * @param {Array<number>} body.tagIds - 标签ID数组
 * @returns {object} { message: string }
 */
router.post("/:id/tags", authRequired, async (req, res) => {
  try {
    const articleId = req.params.id;
    const { tagIds } = req.body;
    
    // 这里需要添加权限检查，确保是文章作者
    // 暂时简化处理，实际实现时需要先查询文章作者并验证
    
    await tagsDao.addTagsToArticle(articleId, tagIds);
    res.json({ message: "Tags added successfully" });
  } catch (error) {
    console.error("Error adding tags to article:", error);
    res.status(400).json({ error: error.message || "Failed to add tags" });
  }
});

export default router;
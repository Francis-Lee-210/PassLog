import express from "express";
import * as tagsDao from "../../data/tags-dao.js";
import { authRequired } from "../../middleware/auth.js";

const router = express.Router();

/**
 * GET /api/tags
 * 获取所有标签列表
 * @returns {Array} 标签列表
 */
router.get("/", async (req, res) => {
  try {
    const tags = await tagsDao.getAllTags();
    res.json(tags);
  } catch (error) {
    console.error("Error fetching tags:", error);
    res.status(500).json({ error: error.message || "获取标签列表失败" });
  }
});

/**
 * POST /api/tags
 * 创建新标签（需要管理员权限）
 * @param {string} body.name - 标签名称
 * @returns {object} 创建的标签信息
 */
router.post("/", authRequired, async (req, res) => {
  try {
    // 这里可以添加管理员权限检查
    const { name } = req.body;
    
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "标签名称不能为空" });
    }
    
    const tag = await tagsDao.createTag(name);
    res.status(201).json(tag);
  } catch (error) {
    console.error("Error creating tag:", error);
    res.status(400).json({ error: error.message || "创建标签失败" });
  }
});

/**
 * PUT /api/tags/:id
 * 更新标签（需要管理员权限）
 * @param {number} params.id - 标签ID
 * @param {string} body.name - 新标签名称
 * @returns {object} 更新后的标签信息
 */
router.put("/:id", authRequired, async (req, res) => {
  try {
    // 这里可以添加管理员权限检查
    const tagId = req.params.id;
    const { name } = req.body;
    
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "标签名称不能为空" });
    }
    
    const tag = await tagsDao.updateTag(tagId, name);
    res.json(tag);
  } catch (error) {
    console.error("Error updating tag:", error);
    res.status(400).json({ error: error.message || "更新标签失败" });
  }
});

/**
 * DELETE /api/tags/:id
 * 删除标签（需要管理员权限）
 * @param {number} params.id - 标签ID
 * @returns {object} { message: string }
 */
router.delete("/:id", authRequired, async (req, res) => {
  try {
    // 这里可以添加管理员权限检查
    const tagId = req.params.id;
    
    await tagsDao.deleteTag(tagId);
    res.json({ message: "标签删除成功" });
  } catch (error) {
    console.error("Error deleting tag:", error);
    res.status(400).json({ error: error.message || "删除标签失败" });
  }
});

/**
 * GET /api/search/articles
 * 搜索文章（支持标签、关键词组合搜索）
 * @param {string} query.q - 搜索关键词
 * @param {string} query.tagIds - 标签ID列表，逗号分隔
 * @param {string} query.sortBy - 排序方式
 * @param {string} query.limit - 每页数量
 * @param {string} query.offset - 偏移量
 * @returns {Array} 文章列表
 */
router.get("/articles", async (req, res) => {
  try {
    const { q, tagIds, sortBy, limit, offset } = req.query;
    
    // 解析标签ID列表
    let parsedTagIds = [];
    if (tagIds) {
      parsedTagIds = tagIds.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
    }
    
    const articles = await tagsDao.searchArticles({
      q,
      tagIds: parsedTagIds,
      sortBy,
      limit: parseInt(limit) || 10,
      offset: parseInt(offset) || 0
    });
    
    res.json(articles);
  } catch (error) {
    console.error("Error searching articles:", error);
    res.status(500).json({ error: error.message || "搜索文章失败" });
  }
});

/**
 * GET /api/articles/:id/tags
 * 获取文章的所有标签
 * @param {number} params.id - 文章ID
 * @returns {Array} 标签列表
 */
router.get("/articles/:id/tags", async (req, res) => {
  try {
    const articleId = req.params.id;
    const tags = await tagsDao.getArticleTags(articleId);
    res.json(tags);
  } catch (error) {
    console.error("Error fetching article tags:", error);
    res.status(500).json({ error: error.message || "获取文章标签失败" });
  }
});

/**
 * POST /api/articles/:id/tags
 * 为文章添加标签（需要登录且是文章作者）
 * @param {number} params.id - 文章ID
 * @param {Array<number>} body.tagIds - 标签ID数组
 * @returns {object} { message: string }
 */
router.post("/articles/:id/tags", authRequired, async (req, res) => {
  try {
    const articleId = req.params.id;
    const { tagIds } = req.body;
    
    // 这里需要添加权限检查，确保是文章作者
    // 暂时简化处理，实际实现时需要先查询文章作者并验证
    
    await tagsDao.addTagsToArticle(articleId, tagIds);
    res.json({ message: "标签添加成功" });
  } catch (error) {
    console.error("Error adding tags to article:", error);
    res.status(400).json({ error: error.message || "添加标签失败" });
  }
});

export default router;
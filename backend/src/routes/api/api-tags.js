import express from "express";
import * as tagsDao from "../../data/tags-dao.js";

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
    res.status(500).json({ error: error.message || "Failed to fetch tags list" });
  }
});

// /**
//  * POST /api/tags
//  * 创建新标签（需要管理员权限）
//  * @param {string} body.name - 标签名称
//  * @returns {object} 创建的标签信息
//  */
// router.post("/", authRequired, async (req, res) => {
//   try {
//     // 这里可以添加管理员权限检查
//     const { name } = req.body;
    
//     if (!name || name.trim() === "") {
//       return res.status(400).json({ error: "标签名称不能为空" });
//     }
    
//     const tag = await tagsDao.createTag(name);
//     res.status(201).json(tag);
//   } catch (error) {
//     console.error("Error creating tag:", error);
//     res.status(400).json({ error: error.message || "创建标签失败" });
//   }
// });

// /**
//  * PUT /api/tags/:id
//  * 更新标签（需要管理员权限）
//  * @param {number} params.id - 标签ID
//  * @param {string} body.name - 新标签名称
//  * @returns {object} 更新后的标签信息
//  */
// router.put("/:id", authRequired, async (req, res) => {
//   try {
//     // 这里可以添加管理员权限检查
//     const tagId = req.params.id;
//     const { name } = req.body;
    
//     if (!name || name.trim() === "") {
//       return res.status(400).json({ error: "标签名称不能为空" });
//     }
    
//     const tag = await tagsDao.updateTag(tagId, name);
//     res.json(tag);
//   } catch (error) {
//     console.error("Error updating tag:", error);
//     res.status(400).json({ error: error.message || "更新标签失败" });
//   }
// });

// /**
//  * DELETE /api/tags/:id
//  * 删除标签（需要管理员权限）
//  * @param {number} params.id - 标签ID
//  * @returns {object} { message: string }
//  */
// router.delete("/:id", authRequired, async (req, res) => {
//   try {
//     // 这里可以添加管理员权限检查
//     const tagId = req.params.id;
    
//     await tagsDao.deleteTag(tagId);
//     res.json({ message: "标签删除成功" });
//   } catch (error) {
//     console.error("Error deleting tag:", error);
//     res.status(400).json({ error: error.message || "删除标签失败" });
//   }
// });

/**
 * GET /api/tags/articles
 * 搜索文章（支持标签、关键词组合搜索）
 * @param {string} query.q - 搜索关键词（例如对文章标题或内容的关键字搜索）
 * @param {string} query.tagIds - 一个以逗号分隔的标签 ID 列表字符串（例如 "1,2,5"）
 * @param {string} query.sortBy - 排序方式（具体含义由 DAO 层的 searchArticles 决定，比如按时间、点赞数等）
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
    res.status(500).json({ error: error.message || "Failed to search articles" });
  }
});

router.get("/:id/articles", async (req, res) => {
  try {
    const tagId = req.params.id;
    const articles = await tagsDao.getArticlesByTagId(tagId);
    res.json(articles);
  } catch (error) {
    console.error("Error fetching articles by tag ID:", error);
    res.status(500).json({ error: error.message || "Failed to fetch articles by tag" });
  }
});

export default router;
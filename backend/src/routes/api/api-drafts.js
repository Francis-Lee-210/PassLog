import express from "express";
import * as draftsDao from "../../data/drafts-dao.js";
import { authRequired } from "../../middleware/auth.js";

const router = express.Router();

/**
 * POST /api/drafts
 * 保存文章草稿
 * @param {string} body.title - 文章标题
 * @param {string} body.content - 文章内容
 * @param {string} body.cover_image - 封面图片路径
 * @returns {object} 保存的草稿信息
 */
router.post("/", authRequired, async (req, res) => {
  try {
    const { title, content, cover_image } = req.body;
    const userId = req.user.id;

    const draft = await draftsDao.saveDraft(userId, {
      title,
      content,
      headerImage: cover_image,
      articleId: null
    });

    res.status(201).json(draft);
  } catch (error) {
    console.error("Error saving draft:", error);
    res.status(400).json({ error: error.message || "Failed to save draft" });
  }
});

/**
 * PUT /api/drafts/:id
 * 更新文章草稿
 * @param {number} params.id - 草稿ID
 * @param {string} body.title - 文章标题
 * @param {string} body.content - 文章内容
 * @param {string} body.cover_image - 封面图片路径
 * @returns {object} 更新后的草稿信息
 */
router.put("/:id", authRequired, async (req, res) => {
  try {
    const draftId = req.params.id;
    const { title, content, cover_image } = req.body;
    const userId = req.user.id;

    const draft = await draftsDao.saveDraft(userId, {
      title,
      content,
      headerImage: cover_image,
      articleId: draftId
    });

    res.json(draft);
  } catch (error) {
    console.error("Error updating draft:", error);
    res.status(400).json({ error: error.message || "Failed to update draft" });
  }
});

/**
 * POST /api/drafts/:id/publish
 * 发布草稿
 * @param {number} params.id - 草稿ID
 * @returns {object} 发布后的文章信息
 */
router.post("/:id/publish", authRequired, async (req, res) => {
  try {
    const draftId = req.params.id;
    const userId = req.user.id;

    const article = await draftsDao.publishDraft(userId, draftId);
    res.json(article);
  } catch (error) {
    console.error("Error publishing draft:", error);
    res.status(400).json({ error: error.message || "Failed to publish draft" });
  }
});

/**
 * GET /api/drafts
 * 获取当前用户的草稿列表
 * @param {string} query.limit - 每页数量
 * @param {string} query.offset - 偏移量
 * @returns {Array} 草稿列表
 */
router.get("/", authRequired, async (req, res) => {
  try {
    const { limit, offset } = req.query;
    const userId = req.user.id;
    
    const drafts = await draftsDao.getUserDrafts(userId, {
      limit: parseInt(limit) || 10,
      offset: parseInt(offset) || 0
    });
    
    res.json(drafts);
  } catch (error) {
    console.error("Error fetching drafts:", error);
    res.status(500).json({ error: error.message || "Failed to fetch drafts" });
  }
});

/**
 * GET /api/drafts/:id
 * 获取草稿详情
 * @param {number} params.id - 草稿ID
 * @returns {object} 草稿信息
 */
router.get("/:id", authRequired, async (req, res) => {
  try {
    const draftId = req.params.id;
    const userId = req.user.id;

    const draft = await draftsDao.getDraftById(userId, draftId);
    res.json(draft);
  } catch (error) {
    console.error("Error fetching draft:", error);
    res.status(404).json({ error: error.message || "Draft not found" });
  }
});

/**
 * DELETE /api/drafts/:id
 * 删除草稿
 * @param {number} params.id - 草稿ID
 * @returns {object} { message: string }
 */
router.delete("/:id", authRequired, async (req, res) => {
  try {
    const draftId = req.params.id;
    const userId = req.user.id;

    await draftsDao.deleteDraft(userId, draftId);
    res.json({ message: "Draft deleted successfully" });
  } catch (error) {
    console.error("Error deleting draft:", error);
    res.status(400).json({ error: error.message || "Failed to delete draft" });
  }
});

export default router;
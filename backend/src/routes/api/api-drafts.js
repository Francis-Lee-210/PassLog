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

    // 字段映射：前端传 cover_image，DAO 期望 headerImage
    const draft = await draftsDao.saveDraft(userId, {
      title,
      content,
      headerImage: cover_image ?? null,
    });

    res.status(201).json(draft);
  } catch (error) {
    console.error("Error saving draft:", error);
    res.status(400).json({ error: error.message || "保存草稿失败" });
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

    // 使用 saveDraft 进行“更新草稿”，通过传入 articleId
    const draft = await draftsDao.saveDraft(userId, {
      title,
      content,
      headerImage: cover_image ?? null,
      articleId: parseInt(draftId)
    });

    res.json(draft);
  } catch (error) {
    console.error("Error updating draft:", error);
    res.status(400).json({ error: error.message || "更新草稿失败" });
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

    // 参数顺序：userId 在前，articleId 在后
    const article = await draftsDao.publishDraft(userId, parseInt(draftId));
    res.json(article);
  } catch (error) {
    console.error("Error publishing draft:", error);
    res.status(400).json({ error: error.message || "发布草稿失败" });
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
    res.status(500).json({ error: error.message || "获取草稿列表失败" });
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

    const draft = await draftsDao.getDraftById(userId, parseInt(draftId));
    res.json(draft);
  } catch (error) {
    console.error("Error fetching draft:", error);
    res.status(404).json({ error: error.message || "草稿不存在" });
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

    await draftsDao.deleteDraft(userId, parseInt(draftId));
    res.json({ message: "草稿已删除" });
  } catch (error) {
    console.error("Error deleting draft:", error);
    res.status(400).json({ error: error.message || "删除草稿失败" });
  }
});

export default router;
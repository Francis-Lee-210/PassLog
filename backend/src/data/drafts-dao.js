import { getDatabase, getCurrentTimestamp } from "./database.js";


/**
 * 保存文章草稿
 * @param {number} userId - 用户ID
 * @param {object} draftData - 草稿数据
 * @param {string} draftData.title - 标题
 * @param {string} draftData.content - 内容
 * @param {string|null} draftData.headerImage - 头部图片URL
 * @param {number|null} draftData.articleId - 文章ID（编辑现有草稿时需要）
 * @returns {Promise<object>} 操作结果
 */

export async function saveDraft(userId, { title, content, headerImage, articleId = null }) {
  const db = await getDatabase();

  try {
    if (articleId) {
      // 更新现有草稿
      const now = getCurrentTimestamp();
      const result = await db.run(
        `UPDATE articles 
         SET title = ?, content = ?, header_image = ?, is_draft = 1, updated_at = ? 
         WHERE article_id = ? AND user_id = ?`,
        [title, content, headerImage, now, articleId, userId]
      );

      if (result.changes === 0) {
        throw new Error("Draft not found or no permission");
      }

      return {
        articleId,
        message: "Draft updated successfully"
      };
    } else {
      // 创建新草稿
      const result = await db.run(
        `INSERT INTO articles (user_id, title, content, header_image, is_draft) 
         VALUES (?, ?, ?, ?, 1)`,
        [userId, title, content, headerImage]
      );

      return {
        articleId: result.lastID,
        message: "Draft saved successfully"
      };
    }
  } catch (error) {
    console.error("Error saving draft:", error);
    throw error;
  }
}

/**
 * 发布草稿为正式文章
 * @param {number} userId - 用户ID
 * @param {number} articleId - 草稿ID
 * @returns {Promise<object>} 操作结果
 */
export async function publishDraft(userId, articleId) {
  const db = await getDatabase();

  try {
    const now = getCurrentTimestamp();
    const result = await db.run(
        "UPDATE articles SET is_draft = 0, updated_at = ? WHERE article_id = ? AND user_id = ? AND is_draft = 1",
        [now, articleId, userId]
    );

    if (result.changes === 0) {
      throw new Error("Draft not found, no permission, or already published");
    }

    return {
      articleId,
      message: "Article published successfully"
    };
  } catch (error) {
    console.error("Error publishing draft:", error);
    throw error;
  }
}

/**
 * 获取用户的草稿列表
 * @param {number} userId - 用户ID
 * @param {object} options - 选项
 * @param {number} options.limit - 限制数量
 * @param {number} options.offset - 偏移量
 * @returns {Promise<Array>} 草稿列表
 */
export async function getUserDrafts(userId, { limit = 10, offset = 0 } = {}) {
  const db = await getDatabase();

  const sql = `
    SELECT * FROM articles 
    WHERE user_id = ? AND is_draft = 1 
    ORDER BY updated_at DESC 
    LIMIT ? OFFSET ?
  `;

  try {
    return await db.all(sql, [userId, limit, offset]);
  } catch (error) {
    console.error("Error fetching user drafts:", error);
    throw new Error("Failed to fetch drafts");
  }
}

/**
 * 获取草稿详情
 * @param {number} userId - 用户ID
 * @param {number} articleId - 草稿ID
 * @returns {Promise<object>} 草稿详情
 */
export async function getDraftById(userId, articleId) {
  const db = await getDatabase();

  try {
    const draft = await db.get(
      "SELECT * FROM articles WHERE article_id = ? AND user_id = ? AND is_draft = 1",
      [articleId, userId]
    );

    if (!draft) {
      throw new Error("Draft not found or no permission");
    }

    return draft;
  } catch (error) {
    console.error("Error fetching draft:", error);
    throw error;
  }
}

/**
 * 删除草稿
 * @param {number} userId - 用户ID
 * @param {number} articleId - 草稿ID
 * @returns {Promise<object>} 操作结果
 */
export async function deleteDraft(userId, articleId) {
  const db = await getDatabase();

  try {
    const result = await db.run(
      "DELETE FROM articles WHERE article_id = ? AND user_id = ? AND is_draft = 1",
      [articleId, userId]
    );

    if (result.changes === 0) {
      throw new Error("Draft not found or no permission");
    }

    return {
      message: "Draft deleted successfully"
    };
  } catch (error) {
    console.error("Error deleting draft:", error);
    throw error;
  }
}
import { getDatabase } from "./database.js";

/**
 * 获取所有标签
 * @returns {Promise<Array>} 标签列表
 */
export async function getAllTags() {
  const db = await getDatabase();
  
  try {
    return await db.all(
      "SELECT * FROM tags ORDER BY tag_id ASC"
    );
  } catch (error) {
    console.error("Error fetching tags:", error);
    throw new Error("Failed to fetch tags");
  }
}

// /**
//  * 创建新标签
//  * @param {string} name - 标签名称
//  * @returns {Promise<object>} 创建的标签
//  */
// export async function createTag(name) {
//   const db = await getDatabase();
  
//   try {
//     const result = await db.run(
//       "INSERT INTO tags (tag_name) VALUES (?)",
//       [name.trim()]
//     );
    
//     return {
//       tagId: result.lastID,
//       name: name.trim(),
//       message: "标签创建成功"
//     };
//   } catch (error) {
//     console.error("Error creating tag:", error);
//     throw new Error("创建标签失败");
//   }
// }

// /**
//  * 更新标签
//  * @param {number} tagId - 标签ID
//  * @param {string} name - 新标签名称
//  * @returns {Promise<object>} 更新后的标签
//  */
// export async function updateTag(tagId, name) {
//   const db = await getDatabase();
  
//   try {
//     const result = await db.run(
//       "UPDATE tags SET tag_name = ? WHERE tag_id = ?",
//       [name.trim(), tagId]
//     );
    
//     if (result.changes === 0) {
//       throw new Error("标签不存在");
//     }
    
//     return {
//       tagId,
//       name: name.trim(),
//       message: "标签更新成功"
//     };
//   } catch (error) {
//     console.error("Error updating tag:", error);
//     throw error;
//   }
// }

// /**
//  * 删除标签
//  * @param {number} tagId - 标签ID
//  * @returns {Promise<void>}
//  */
// export async function deleteTag(tagId) {
//   const db = await getDatabase();
  
//   try {
//     // 先删除关联关系
//     await db.run("DELETE FROM article_tags WHERE tag_id = ?", [tagId]);
//     // 再删除标签
//     const result = await db.run("DELETE FROM tags WHERE tag_id = ?", [tagId]);
    
//     if (result.changes === 0) {
//       throw new Error("标签不存在");
//     }
//   } catch (error) {
//     console.error("Error deleting tag:", error);
//     throw error;
//   }
// }

/**
 * 为文章添加标签
 * @param {number} articleId - 文章ID
 * @param {Array<number>} tagIds - 标签ID数组
 * @returns {Promise<void>}
 */
export async function addTagsToArticle(articleId, tagIds) {
  const db = await getDatabase();
  
  try {
    // 先删除已有的标签关联
    await db.run("DELETE FROM article_tags WHERE article_id = ?", [articleId]);
    
    // 添加新的标签关联
    if (tagIds && tagIds.length > 0) {
      const insertQuery = "INSERT INTO article_tags (article_id, tag_id) VALUES (?, ?)";
      for (const tagId of tagIds) {
        await db.run(insertQuery, [articleId, tagId]);
      }
    }
  } catch (error) {
    console.error("Error adding tags to article:", error);
    throw new Error("Failed to add tags to article");
  }
}

/**
 * 获取文章的所有标签
 * @param {number} articleId - 文章ID
 * @returns {Promise<Array>} 标签列表
 */
export async function getArticleTags(articleId) {
  const db = await getDatabase();
  
  try {
    return await db.all(
      `SELECT t.* 
       FROM tags t 
       JOIN article_tags at ON t.tag_id = at.tag_id 
       WHERE at.article_id = ?`,
      [articleId]
    );
  } catch (error) {
    console.error("Error fetching article tags:", error);
    throw new Error("Failed to fetch article tags");
  }
}

/**
 * 获取某个标签下的所有文章
 * @param {number} tagId - 标签ID
 * @returns {Promise<Array>} 文章列表
 */
export async function getArticlesByTagId(tagId) {
  const db = await getDatabase();
  
  try {
    return await db.all(
      `SELECT a.*, u.username, u.profile_pic_url
       FROM articles a
       JOIN users u ON a.user_id = u.user_id
       JOIN article_tags at ON a.article_id = at.article_id
       WHERE at.tag_id = ? AND a.is_draft = 0
       ORDER BY a.created_at DESC`,
      [tagId]
    );
  } catch (error) {
    console.error("Error fetching articles by tag ID:", error);
    throw new Error("Failed to fetch articles by tag");
  }
}



/**
 * 搜索文章（支持标签、关键词组合搜索）
 * @param {object} params - 搜索参数
 * @param {string} params.q - 搜索关键词
 * @param {Array<number>} params.tagIds - 标签ID数组
 * @param {string} params.sortBy - 排序方式
 * @param {number} params.limit - 限制数量
 * @param {number} params.offset - 偏移量
 * @returns {Promise<Array>} 文章列表
 */
export async function searchArticles({ q, tagIds, sortBy = "date", limit = 10, offset = 0 } = {}) {
  const db = await getDatabase();
  
  let sql = `
    SELECT DISTINCT a.*, u.username, u.profile_pic_url
    FROM articles a
    JOIN users u ON a.user_id = u.user_id
  `;
  
  const params = [];
  const conditions = [];
  
  // 只搜索已发布的文章（非草稿）
  conditions.push("a.is_draft = 0");
  
  // 标签筛选
  if (tagIds && tagIds.length > 0) {
    sql += " JOIN article_tags at ON a.article_id = at.article_id";
    conditions.push(`at.tag_id IN (${tagIds.map(() => "?").join(", ")})`);
    params.push(...tagIds);
  }
  
  // 关键词搜索
  if (q) {
    conditions.push("(a.title LIKE ? OR a.content LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  
  // 添加WHERE条件
  if (conditions.length > 0) {
    sql += " WHERE " + conditions.join(" AND ");
  }
  
  // 排序
  if (sortBy === "title") sql += " ORDER BY a.title COLLATE NOCASE ASC";
  else if (sortBy === "username") sql += " ORDER BY u.username COLLATE NOCASE ASC";
  else if (sortBy === "likes") sql += " ORDER BY a.likes DESC";
  else sql += " ORDER BY a.created_at DESC";
  
  // 分页
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);
  
  try {
    return await db.all(sql, params);
  } catch (error) {
    console.error("Error searching articles:", error);
    throw new Error("Failed to search articles");
  }
}
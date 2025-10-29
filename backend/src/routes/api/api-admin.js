import express from "express";
import { getAllUsers, deleteUserById } from "../../data/admin-dao.js";
import { authRequired, adminRequired } from "../../middleware/auth.js";
import { ApiError } from "../../middleware/errorHandler.js";

const router = express.Router();


// 获取所有用户（管理员）
/**
 * @route GET /api/admin/users
 * @desc 获取所有用户列表（不包含密码哈希）
 * @access Private (Admin)
 */
router.get("/users", authRequired, adminRequired, async (req, res, next) => {
    try {
        const users = await getAllUsers();
        res.json({ code: "SUCCESS", users });
    } catch (err) {
        console.error("Error fetching users:", err);
        next(err);
    }
});

// 删除指定用户（仅管理员）
/**
 * @route DELETE /api/admin/users/:id
 * @desc 删除指定用户
 * @access Private (Admin)
 */
router.delete("/users/:id", authRequired, adminRequired, async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        
        // 验证参数
        if (!Number.isInteger(id) || id <= 0) {
            throw new ApiError(400, "VALIDATION_ERROR", "Invalid user id");
        }

        // 防止管理员自删（可选保护）
        if (id === req.user.id) {
            throw new ApiError(403, "FORBIDDEN", "Admin cannot delete self");
        }

        const changes = await deleteUserById(id);
        
        if (changes === 0) {
            throw new ApiError(404, "NOT_FOUND", "User not found");
        }
        
        // 删除成功
        res.json({ code: "SUCCESS", message: "User deleted successfully" });
    } catch (err) {
        console.error("Error deleting user:", err);
        next(err);
    }
});

// 添加新的管理员功能：获取系统统计信息
/**
 * @route GET /api/admin/stats
 * @desc 获取系统统计信息（用户数、文章数、评论数等）
 * @access Private (Admin)
 */
router.get("/stats", authRequired, adminRequired, async (req, res, next) => {
    try {
        const { getDatabase } = await import("../../data/database.js");
        const db = await getDatabase();
        
        // 获取各项统计数据
        const [userCount, articleCount, commentCount] = await Promise.all([
            db.get("SELECT COUNT(*) as count FROM users"),
            db.get("SELECT COUNT(*) as count FROM articles"),
            db.get("SELECT COUNT(*) as count FROM comments")
        ]);
        
        const stats = {
            userCount: userCount.count,
            articleCount: articleCount.count,
            commentCount: commentCount.count,
            timestamp: new Date().toISOString()
        };
        
        res.json({ code: "SUCCESS", stats });
    } catch (err) {
        console.error("Error fetching system stats:", err);
        next(err);
    }
});

export default router;
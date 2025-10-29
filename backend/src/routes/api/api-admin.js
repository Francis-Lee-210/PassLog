import express from "express";
import { getAllUsers, deleteUserById } from "../../data/admin-dao.js";
import { authRequired, adminRequired } from "../../middleware/auth.js";

const router = express.Router();


// 获取所有用户（管理员）
/**
 * @route GET /api/admin/users
 * @desc 获取所有用户列表（不包含密码哈希）
 * @access Private (Admin)
 */
router.get("/users", authRequired, adminRequired, async (req, res) => {
    try {
        const users = await getAllUsers();
        res.json(users);
    } catch (err) {
        console.error("Error fetching users:", err);
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

// 删除指定用户（仅管理员）
/**
 * @route DELETE /api/admin/users/:id
 * @desc 删除指定用户
 * @access Private (Admin)
 */
router.delete("/users/:id", authRequired, adminRequired, async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: "Invalid user id" });
        }

        // 防止管理员自删（可选保护）
        if (id === req.user.id) {
            return res.status(403).json({ error: "Admin cannot delete self" });
        }

        const changes = await deleteUserById(id);
        if (changes === 0) {
            return res.status(404).json({ error: "User not found" });
        }
        // 删除成功，返回 204 No Content
        return res.status(204).send();
    } catch (err) {
        console.error("Error deleting user:", err);
        return res.status(500).json({ error: "Failed to delete user" });
    }
});

export default router;
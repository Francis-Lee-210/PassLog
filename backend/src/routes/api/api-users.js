import express from "express";
import { getDatabase } from "../../data/database.js";
import { authRequired } from "../../middleware/auth.js";

const router = express.Router();

// 获取所有用户（仅返回非敏感字段）
router.get("/", async (_req, res) => {
    const db = await getDatabase();
    const users = await db.all(
        "SELECT user_id, username, real_name, bio, profile_pic_url, is_admin FROM users"
    );
    res.json(users);
});

// 获取当前登录用户自己的详情
router.get("/me", authRequired, async (req, res) => {
    const db = await getDatabase();
    const user = await db.get(
        "SELECT user_id, username, real_name, birthday, bio, profile_pic_url, is_admin FROM users WHERE user_id = ?",
        [req.user.user_id]
    );
    res.json(user);
});

export default router;
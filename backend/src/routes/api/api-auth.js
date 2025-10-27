// 实现登录功能
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getDatabase } from "../../data/database.js";

const router = express.Router();

// 注册
router.post("/register", async (req, res) => {
    const { username, password, real_name, birthday, bio, profile_pic_url, is_admin } = req.body;
    const db = await getDatabase();
    const hash = bcrypt.hashSync(password, 10);

    try {
        const result = await db.run(
            `INSERT INTO users (username, password_hash, real_name, birthday, bio, profile_pic_url, is_admin)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [username, hash, real_name, birthday, bio || null, profile_pic_url || null, is_admin || 0]
        );
        res.status(201).json({ id: result.lastID });
    } catch (e) {
        if (e.code === "SQLITE_CONSTRAINT") return res.status(409).send("Username taken");
        res.status(500).send("Server error");
    }
});

// 登录
router.post("/login", async (req, res) => {
    const { username, password } = req.body;
    const db = await getDatabase();
    const user = await db.get("SELECT * FROM users WHERE username = ?", [username]);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
        return res.status(401).send("Invalid credentials");
    }
    const token = jwt.sign(
        { user_id: user.user_id, username: user.username, isAdmin: false },
        process.env.JWT_SECRET ?? "default-secret-key"
    );
    res.json({ token });
});

export default router;
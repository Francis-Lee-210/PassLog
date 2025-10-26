import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { findUserByUsername, createUser } from "../../data/users-dao.js";

const router = express.Router();

// 注册：POST /api/register
router.post("/register", async (req, res) => {
  try {
    const { username, password, birthday, bio } = req.body || {};
    if (!username || !password) {
      return res.status(422).json({ code: "INVALID", message: "username & password required" });
    }
    const exists = await findUserByUsername(username);
    if (exists) return res.status(409).json({ code: "CONFLICT", message: "username taken" });

    const hash = bcrypt.hashSync(password, 10); // bcrypt 内置盐
    const newUserId = await createUser({ username, password_hash: hash, birthday: birthday ?? null, bio: bio ?? "" });
    return res.status(201).json({ user_id: newUserId, username });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "db error" });
  }
});

// 登录：POST /api/login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(422).json({ code: "INVALID", message: "username & password required" });
    }
    const user = await findUserByUsername(username);
    if (!user) return res.status(401).json({ code: "UNAUTHORIZED", message: "invalid credentials" });

    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(401).json({ code: "UNAUTHORIZED", message: "invalid credentials" });

    const token = jwt.sign(
      { id: user.user_id, username: user.username, isAdmin: !!user.is_admin },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );
    return res.json({ token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "db error" });
  }
});

export default router;
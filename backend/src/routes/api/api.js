import express from "express";

const router = express.Router();

// 新增：/api/register, /api/login
import authRoutes from "./api-auth.js";
router.use("/", authRoutes);

// 新增：Users 路由 - 路径前缀为 /users
import usersRoutes from "./api-users.js";
router.use("/users", usersRoutes);

export default router;

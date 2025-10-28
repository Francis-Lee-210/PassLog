import express from "express";

const router = express.Router();

// 新增：/api/register, /api/login
import authRoutes from "./api-auth.js";
router.use("/", authRoutes);

// 新增：Users 路由 - 路径前缀为 /users
import usersRoutes from "./api-users.js";
router.use("/users", usersRoutes);

import usersRouter from "./api-users.js";
router.use("/users", usersRouter);

import articlesRouter from './api-articles.js';
router.use("/articles", articlesRouter);

import commentsRouter from "./api-comments.js";
router.use("", commentsRouter); // 直接使用空前缀，让评论路由正确映射到/api/articles/:id/comments

export default router;

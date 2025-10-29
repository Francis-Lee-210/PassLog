import express from "express";

const router = express.Router();

import authRoutes from "./api-auth.js";
router.use("/", authRoutes);

import usersRouter from "./api-users.js";
router.use("/users", usersRouter);

import articlesRouter from './api-articles.js';
router.use("/articles", articlesRouter);

import commentsRouter from "./api-comments.js";
router.use("", commentsRouter); // 直接使用空前缀，让评论路由正确映射到/api/articles/:id/comments

import adminRoutes from "./api-admin.js";
router.use("/admin", adminRoutes);

export default router;

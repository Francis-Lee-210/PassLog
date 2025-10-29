import express from "express";

const router = express.Router();

// import auth routes
// 新增：/api/register, /api/login
import authRouter from "./api-auth.js";
router.use("/", authRouter);

// 新增：Users 路由 - 路径前缀为 /users
import usersRouter from "./api-users.js";
router.use("/users", usersRouter);

// 新增：Articles 路由 - 路径前缀为 /articles
import articlesRouter from './api-articles.js';
router.use("/articles", articlesRouter);

// 新增：Comments 路由
import commentsRouter from "./api-comments.js";
router.use("/comments", commentsRouter);

export default router;

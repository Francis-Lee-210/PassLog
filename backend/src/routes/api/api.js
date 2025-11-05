import express from "express";

const router = express.Router();

import authRoutes from "./api-auth.js";
router.use("/", authRoutes);

import usersRouter from "./api-users.js";
router.use("/users", usersRouter);

import articlesRouter from './api-articles.js';
router.use("/articles", articlesRouter);

import commentsRouter from "./api-comments.js";
router.use("/articles", commentsRouter);

import adminRoutes from "./api-admin.js";
router.use("/admin", adminRoutes);

import notificationsRouter from "./api-notifications.js";
router.use("/notifications", notificationsRouter);

import tagsRouter from "./api-tags.js";
router.use("/tags", tagsRouter);

import tagArticlesRouter from "./api-tag-articles.js";
router.use("/articles", tagArticlesRouter);

import favoritesRouter from "./api-favorites.js";
router.use("/favorites", favoritesRouter);

import draftsRouter from "./api-drafts.js";
router.use("/drafts", draftsRouter);

export default router;

import express from "express";

const router = express.Router();

// import child routes
import tempRoutes from "./api-temp.js";
router.use("/messages", tempRoutes);

import usersRouter from "../users.js";
router.use("/users", usersRouter);

import articlesRouter from '../articles.js';
router.use("/articles", articlesRouter);

import authRoutes from "../auth.js";
router.use("/auth", authRoutes);

import commentsRouter from "../comments.js";
router.use("/comments", commentsRouter);

export default router;

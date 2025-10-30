import express from "express";

const router = express.Router();

// import child routes
import tempRoutes from "./api-temp.js";
router.use("/messages", tempRoutes);

import notificationsRouter from "./api-notifications.js";
router.use("/notifications", notificationsRouter);

import tagsRouter from "./api-tags.js";
router.use("/tags", tagsRouter);

import favoritesRouter from "./api-favorites.js";
router.use("/favorites", favoritesRouter);

import draftsRouter from "./api-drafts.js";
router.use("/drafts", draftsRouter);

export default router;

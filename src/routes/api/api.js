import express from "express";

const router = express.Router();

// import auth routes
// 新增：/api/register, /api/login
import authRoutes from "./api-auth.js";
router.use("/", authRoutes);

// 新增：Users 路由 - 路径前缀为 /users
import usersRoutes from "./api-users.js";
router.use("/users", usersRoutes);

// import comment routes
import commentRoutes from "./api-comments.js";   // 导出相关route
router.use("/comments", commentRoutes);   // 挂载到主route的/comments路径下。这样 api-comments.js 中定义的所有子路由就会以 /comments 开头对外提供

import articleRoutes from "./api-articles.js";   // 导出相关route
router.use("/articles", articleRoutes); 

// Admin 路由 - 路径前缀为 /admin
import adminRoutes from "./api-admin.js";
router.use("/admin", adminRoutes);


export default router;

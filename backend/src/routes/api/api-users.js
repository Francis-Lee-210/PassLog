import express from "express";
import { findUserByUsername, findUserById, updateUserProfile, deleteUser } from "../../data/users-dao.js";

import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { authRequired } from "../../middleware/auth.js";
import { setUserProfilePicUrl } from "../../data/users-dao.js";

const router = express.Router();

// 检查用户名 GET /api/users/check-username?username=xxx
router.get("/check-username", async (req, res) => {
  try {
    const { username } = req.query || {};
    if (!username) return res.status(400).json({ code: "BAD_QUERY", message: "username required" });
    const user = await findUserByUsername(username);
    return res.json({ available: !user });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "db error" });
  }
});

// 计算默认上传目录（可用 env 覆盖）
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultDir = path.join(__dirname, "../../../uploads/profile");

// 确保上传目录存在
if (!fs.existsSync(defaultDir)) {
  fs.mkdirSync(defaultDir, { recursive: true });
}

// 头像图片类型限制：jpeg, png, webp（可按需增加）
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
// 用 diskStorage：自定义文件名，保留正确扩展名
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.PROFILE_PIC_DIR || defaultDir;
    // 再次确保目录存在（防止运行时被删除）
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // 从原始文件名取扩展名；若没有或不可信，则根据 mimetype 兜底
    const extRaw = (path.extname(file.originalname) || "").toLowerCase();
    const extByMime =
      file.mimetype === "image/png"  ? ".png"  :
      file.mimetype === "image/webp" ? ".webp" :
      ".jpg"; // 默认按 jpg 兜底
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(extRaw) ? extRaw : extByMime;
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
    cb(null, name);
  }
});
const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
  cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "profilePic"));
};
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 头像图片大小限制：10MB
});

// 获取当前登录用户信息 GET /api/users/me
router.get("/me", authRequired, async (req, res) => {
  try {
    // 从认证中间件获取用户ID
    const userId = req.user.id;
    // 查询用户信息
    const user = await findUserById(userId);
    
    if (!user) {
      return res.status(404).json({ code: "NOT_FOUND", message: "User not found" });
    }
    
    // 返回用户信息，排除敏感字段
    const { password, ...userInfo } = user;
    return res.json(userInfo);
  } catch (e) {
    console.error("Get user info failed:", e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "Server error" });
  }
});

// 通过ID获取用户信息 GET /api/users/:id
router.get("/:id", async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ code: "BAD_REQUEST", message: "Invalid user ID" });
    }
    
    // 查询用户信息
    const user = await findUserById(userId);
    
    if (!user) {
      return res.status(404).json({ code: "NOT_FOUND", message: "User not found" });
    }
    
    // 返回用户信息，排除敏感字段
    const { password_hash, is_admin, ...userInfo } = user;
    return res.json(userInfo);
  } catch (e) {
    console.error("Get user by ID failed:", e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "Server error" });
  }
});

// 获取用户互动数据 GET /api/users/:id/interactions
router.get("/:id/interactions", async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ code: "BAD_REQUEST", message: "Invalid user ID" });
    }
    
    // 简单实现用户互动数据
    // 在实际应用中，应该从数据库获取真实的互动数据
    const interactionsData = {
      articles_count: 0,
      comments_count: 0,
      likes_count: 0,
      followers_count: 0
    };
    
    return res.json(interactionsData);
  } catch (e) {
    console.error("Get user interactions failed:", e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "Server error" });
  }
});

// 上传用户头像 POST /api/users/me/profile-pic  (form field: profilePic)
router.post("/me/profile-pic", authRequired, upload.single("profilePic"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ code: "BAD_REQUEST", message: "no file" });
    // 现在 filename 已含扩展名；用相对路径以便静态访问
    const relPath = `uploads/profile/${req.file.filename}`;
    await setUserProfilePicUrl(req.user.id, relPath);
    return res.json({ profilePicUrl: "/" + relPath });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "db error" });
  }
});

// 更新用户个人资料 PUT /api/users/me
router.put("/me", authRequired, async (req, res) => {
  try {
    const userId = req.user.id;
    const { real_name = '', birthday = null, bio = '' } = req.body || {};

    const updatedUser = await updateUserProfile(userId, { real_name, birthday, bio });

    if (!updatedUser) {
      return res.status(404).json({ code: "NOT_FOUND", message: "User not found" });
    }

    // 排除敏感字段
    const { password, ...userInfo } = updatedUser;
    return res.json(userInfo);
  } catch (e) {
    console.error("Update user profile failed:", e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "Server error" });
  }
});

// 删除当前用户账号 DELETE /api/users/me
router.delete("/me", authRequired, async (req, res) => {
  try {
    const userId = req.user.id;

    // 确认用户存在
    const user = await findUserById(userId);
    if (!user) {
      return res.status(404).json({ code: "NOT_FOUND", message: "User not found" });
    }

    // 执行联级删除
    await deleteUser(userId);

    return res.json({
      success: true,
      message: "Account and all associated data deleted successfully"
    });
  } catch (e) {
    console.error("Delete user account failed:", e);
    return res.status(500).json({
      code: "SERVER_ERROR",
      message: "Failed to delete account. Please try again later."
    });
  }
});

export default router;
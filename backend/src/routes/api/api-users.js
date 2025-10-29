import express from "express";
import { findUserByUsername, findUserById, getAllUsers, deleteUser, updateUserProfile, changePassword, selfDeleteAccount, setUserProfilePicUrl } from "../../data/users-dao.js";
import { authRequired, adminRequired } from "../../middleware/auth.js";
import { ApiError } from "../../middleware/errorHandler.js";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();

// 检查用户名 GET /api/users/check-username?username=xxx
router.get("/check-username", async (req, res, next) => {
  try {
    const { username } = req.query || {};
    if (!username) throw new ApiError(400, "BAD_QUERY", "Username required");
    const user = await findUserByUsername(username);
    return res.json({ code: "SUCCESS", available: !user });
  } catch (e) {
    console.error(e);
    next(e);
  }
});

// 计算默认上传目录（可用 env 覆盖）
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultDir = path.join(__dirname, "../../uploads/profile");
// 头像图片类型限制：jpeg, png, webp（可按需增加）
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
// 用 diskStorage：自定义文件名，保留正确扩展名
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.PROFILE_PIC_DIR || defaultDir);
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
router.get("/me", authRequired, async (req, res, next) => {
  try {
    // 从认证中间件获取用户ID
    const userId = req.user.id;
    // 查询用户信息
    const user = await findUserById(userId);
    
    if (!user) {
      throw new ApiError(404, "NOT_FOUND", "User not found");
    }
    
    // 返回用户信息，排除敏感字段
    const { password, ...userInfo } = user;
    return res.json({ code: "SUCCESS", user: userInfo });
  } catch (e) {
    console.error("Get user info failed:", e);
    next(e);
  }
});

// 上传用户头像 POST /api/users/me/profile-pic  (form field: profilePic)
router.post("/me/profile-pic", authRequired, upload.single("profilePic"), async (req, res, next) => {
  try {
    if (!req.file) throw new ApiError(400, "BAD_REQUEST", "No file provided");
    // 现在 filename 已含扩展名；用相对路径以便静态访问
    const relPath = `uploads/profile/${req.file.filename}`;
    await setUserProfilePicUrl(req.user.id, relPath);
    return res.json({ code: "SUCCESS", profilePicUrl: "/" + relPath });
  } catch (e) {
    console.error(e);
    next(e);
  }
});

/**
 * GET /api/users
 * 获取所有用户列表（仅限管理员）
 */
router.get("/", authRequired, adminRequired, async (req, res, next) => {
  try {
    const users = await getAllUsers();
    res.json({ code: "SUCCESS", users });
  } catch (err) {
    console.error("Error getting users list:", err);
    next(err);
  }
});

/**
 * DELETE /api/users/:id
 * 删除用户（仅限管理员）
 * 会级联删除该用户的所有文章、评论和点赞
 */
router.delete("/:id", authRequired, adminRequired, async (req, res, next) => {
  try {
    const userId = req.params.id;
    
    if (!userId || isNaN(parseInt(userId))) {
      throw new ApiError(400, "VALIDATION_ERROR", "Invalid user ID");
    }
    
    const result = await deleteUser(parseInt(userId));
    res.json({ code: "SUCCESS", ...result });
  } catch (err) {
    console.error("Error deleting user:", err);
    next(err);
  }
});

/**
 * PUT /api/users/me
 * 更新个人信息（仅限自己）
 */
router.put("/me", authRequired, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const updateData = req.body;
    
    // 执行更新
    const result = await updateUserProfile(userId, updateData);
    
    res.json({ code: "SUCCESS", ...result });
  } catch (err) {
    console.error("Error updating profile:", err);
    next(err);
  }
});

/**
 * PUT /api/users/me/password
 * 修改密码（仅限自己）
 */
router.put("/me/password", authRequired, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;
    
    // 验证必填字段
    if (!currentPassword || !newPassword) {
      throw new ApiError(400, "VALIDATION_ERROR", "Current password and new password are required");
    }
    
    // 执行密码修改
    const result = await changePassword(userId, currentPassword, newPassword);
    
    res.json({ code: "SUCCESS", ...result });
  } catch (err) {
    console.error("Error changing password:", err);
    next(err);
  }
});

/**
 * DELETE /api/users/me
 * 自助删除账户（仅限自己）
 */
router.delete("/me", authRequired, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { password } = req.body;
    
    // 验证密码字段
    if (!password) {
      throw new ApiError(400, "VALIDATION_ERROR", "Password is required to delete account");
    }
    
    // 执行账户删除
    const result = await selfDeleteAccount(userId, password);
    
    // 注意：删除账户后，客户端应该清除本地存储的token
    res.json({ code: "SUCCESS", ...result });
  } catch (err) {
    console.error("Error deleting account:", err);
    next(err);
  }
});

export default router;
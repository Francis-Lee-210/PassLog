import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { findUserByUsername, createUser, setUserProfilePicUrl } from "../../data/users-dao.js";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const router = express.Router();

// 计算默认上传目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultDir = path.join(__dirname, "../../../uploads/profile");

// 确保上传目录存在
if (!fs.existsSync(defaultDir)) {
  fs.mkdirSync(defaultDir, { recursive: true });
}
// 头像图片类型限制
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

// 配置multer存储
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
    // 生成唯一文件名，保留原始扩展名
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext);
    const timestamp = Date.now();
    cb(null, `${baseName}-${timestamp}${ext}`);
  }
});

// 文件过滤器
// 修改multer配置中的字段名
const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
  cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "profilePic"));
};

// 创建multer实例，用于处理单文件上传
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 限制文件大小为10MB
});

// 注册：POST /api/register - 支持multipart/form-data格式和头像上传
// 修改路由处理中的字段名
router.post("/register", upload.single("profilePic"), async (req, res) => {
  try {
    // 调试信息
    console.log('Received registration request');
    console.log('Request headers:', req.headers['content-type']);
    console.log('Request body:', req.body);
    console.log('Uploaded file:', req.file ? req.file.filename : 'No file uploaded');
    
    const { username, password, real_name, birthday, bio } = req.body || {};
    
    // 验证必填字段
    if (!username || !password || !real_name || !birthday) {
      return res.status(422).json({ code: "INVALID", message: "username, password, real_name and birthday required" });
    }
    
    // 检查用户名是否已存在
    const exists = await findUserByUsername(username);
    if (exists) return res.status(409).json({ code: "CONFLICT", message: "username taken" });

    // 密码哈希处理
    const hash = bcrypt.hashSync(password, 10);
    
    // 处理头像文件（如果有）
    let profilePicUrl = null;
    if (req.file) {
      // 构建相对路径，用于存储到数据库和前端访问
      profilePicUrl = `uploads/profile/${req.file.filename}`;
    }
    
    // 创建用户
    const newUserId = await createUser({ 
      username, 
      password_hash: hash, 
      real_name, 
      birthday, 
      bio: bio || "",
      profile_pic_url: profilePicUrl
    });
    
    // 返回成功响应，包含用户信息和头像URL（如果有）
    return res.status(201).json({ 
      user_id: newUserId, 
      username, 
      real_name,
      profile_pic_url: profilePicUrl ? `/${profilePicUrl}` : null
    });
  } catch (error) {
    console.error("Registration error:", error);
    if (error instanceof multer.MulterError) {
      return res.status(400).json({
        code: "INVALID_FILE",
        message: "Invalid file format, please upload an image file."
      });
    } else if (error.code === "SQLITE_CONSTRAINT") {
      return res.status(409).json({
        code: "CONFLICT",
        message: "Username already exists"
      });
    } else {
      return res.status(500).json({
        code: "INTERNAL_ERROR",
        message: "Internal server error"
      });
    }
  }
});

// 登录：POST /api/login
router.post("/login", async (req, res) => {
  try {
    // 检查请求是否为multipart/form-data格式
    const isMultipart = req.headers['content-type']?.includes('multipart/form-data');
    const body = isMultipart ? req.body : (req.body || {});
    
    const { username, password } = body;
    
    if (!username || !password) {
      return res.status(422).json({ code: "INVALID", message: "username & password required" });
    }
    
    const user = await findUserByUsername(username);
    if (!user) return res.status(401).json({ code: "UNAUTHORIZED", message: "invalid credentials" });

    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(401).json({ code: "UNAUTHORIZED", message: "invalid credentials" });

    const token = jwt.sign(
      { id: user.user_id, username: user.username, isAdmin: !!user.is_admin },
      process.env.JWT_SECRET,
      { expiresIn: "6h" } // Expire in 6 hours
    );
    return res.json({ token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "db error" });
  }
});

// 登出：POST /api/logout
// 由于使用的是JWT认证，后端logout接口相对简单
// 主要是客户端负责清除token，这里提供接口只是为了保持前后端一致性
router.post("/logout", (req, res) => {
  try {
    // 在使用JWT的系统中，服务器端通常不需要特殊处理
    // 因为JWT是无状态的，客户端负责删除token
    // 这里可以根据需要添加日志记录或其他清理工作
    console.log('User logged out');
    return res.json({ message: 'Logged out successfully' });
  } catch (e) {
    console.error('Logout error:', e);
    return res.status(500).json({ code: "SERVER_ERROR", message: "logout error" });
  }
});

export default router;

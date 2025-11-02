// Configure environment variables
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";

// 处理头像文件地址上传
import path from "path";
import { fileURLToPath } from "url";

// 导入错误处理中间件
import { errorHandler, ApiError } from "./middleware/errorHandler.js";

// Set's our port to the PORT environment variable, or 3000 by default if the env is not configured.
const PORT = process.env.PORT ?? 3000;

// Creates the express server
const app = express();

// 处理头像文件地址上传
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
/**
 * Configure middleware (logging, CORS support, JSON parsing support,
 * static files support, cookie parser)
 *
 * CORS is configured to allow cookies and these two origins from fetch() requests.
 * Feel free to reconfigure if required, or add your own middleware.
 */
app.use(morgan("dev"));
app.use(cookieParser());
app.use(
  cors({
    origin: [`http://localhost:${PORT}`, process.env.FRONTEND_ORIGIN, 'http://localhost:5173', 'http://localhost:5174'],
    credentials: true
  })
);
app.use(express.json());
app.use(express.static("public"));
// 使用绝对路径确保正确指向uploads目录
const uploadsPath = path.join(__dirname, "uploads");
app.use("/uploads", express.static(uploadsPath));

// 图片上传路由（用于TinyMCE编辑器）
import multer from "multer";
import fs from "fs";
import { authRequired } from "./middleware/auth.js";

const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    const ext = path.extname(file.originalname);
    cb(null, unique + ext);
  }
});
const upload = multer({ storage });

app.post("/api/upload/image", authRequired, upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "VALIDATION_ERROR", "No image file provided");
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ code: "SUCCESS", url: imageUrl });
  } catch (err) {
    next(err);
  }
});

// Import and use our application routes.
import routes from "./routes/routes.js";
app.use("/", routes);

import articleRoutes from "./routes/api/api-articles.js";
app.use("/articles", articleRoutes);

// 添加404处理中间件
app.use((req, res, next) => {
  next(new ApiError(404, "NOT_FOUND", `Cannot ${req.method} ${req.path}`));
});

// 添加错误处理中间件（放在所有路由之后）
app.use(errorHandler);

// Make sure our database is up and running
import { getDatabase } from "./data/database.js";

// Start the server running.
app.listen(PORT, async () => {
  try {
    await getDatabase();
    console.log(`PGCIT Final Project server listening on port ${PORT}`);
  } catch (error) {
    console.error("Failed to initialize database:", error);
    process.exit(1);
  }
});

// 禁用 ETag，避免 304 Not Modified
app.set('etag', false);

// 为 API 响应添加 no-store，防止浏览器缓存导致 304
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    res.set('Cache-Control', 'no-store');
  }
  next();
});
// ... existing code ...
app.use(
  cors({
    origin: [`http://localhost:${PORT}`, process.env.FRONTEND_ORIGIN, 'http://localhost:5173', 'http://localhost:5174'],
    credentials: true
  })
);
// ... existing code ...

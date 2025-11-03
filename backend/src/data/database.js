import sqlite3 from "sqlite3";
import { Database, open } from "sqlite";
import fs from "fs";
// 添加环境变量和路径处理
import dotenv from "dotenv";
import path from "path";

dotenv.config();

const DB_FILENAME = process.env.DB_FILENAME ?? "project-database.db";
const DB_INIT_SCRIPT = process.env.DB_INIT_SCRIPT ?? "src/sql/init-db.sql";

/** @type Database<sqlite3.Database, sqlite3.Statement> */
let db;

/**
 * Opens the database if it's not already open, then returns it.
 *
 * @returns {Promise<Database<sqlite3.Database, sqlite3.Statement>>} the database
 */
export async function getDatabase() {
  if (!db) {
    db = await openDatabase();
  }
  return db;
}

/**
 * 获取当前时间的字符串表示，带有时区偏移（新西兰奥克兰时间）
 * @returns {string} 格式化的时间字符串
 */
export function getCurrentTimestamp() {
  // 直接使用Date的toLocaleString方法获取新西兰奥克兰时间
  const now = new Date();
  
  // 格式化为SQLite兼容的字符串：YYYY-MM-DD HH:MM:SS
  // 新西兰奥克兰时区标识符
  const options = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Pacific/Auckland'
  };
  
  // 使用Intl.DateTimeFormat格式化日期时间
  const formatter = new Intl.DateTimeFormat('zh-CN', options);
  const parts = formatter.formatToParts(now);
  
  // 提取各个部分
  const year = parts.find(part => part.type === 'year').value;
  const month = parts.find(part => part.type === 'month').value;
  const day = parts.find(part => part.type === 'day').value;
  const hour = parts.find(part => part.type === 'hour').value;
  const minute = parts.find(part => part.type === 'minute').value;
  const second = parts.find(part => part.type === 'second').value;
  
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

/**
 * Opens the database identified in the DB_FILENAME env variable.
 * Then, if it didn't already exist, initializes it.
 *
 * @returns {Promise<Database<sqlite3.Database, sqlite3.Statement>>} the database
 */
async function openDatabase() {
  // 使用常量而不是直接访问环境变量，确保有默认值
  const dbExists = fs.existsSync(DB_FILENAME);
  const db = await open({
    filename: DB_FILENAME,
    driver: sqlite3.Database
  });

  // Enable foreign keys
  await db.exec("PRAGMA foreign_keys = ON")

  // 自动迁移：确保必要列存在
  await ensureSchema(db)

  if (!dbExists) {
    console.log(`Database ${DB_FILENAME} doesn't exist.`);
    await initDatabase(db);
  }

  return db;
}

/**
 * Initializes the database using the init script provided in the DB_INIT_SCRIPT env variable.
 *
 * @param {Database<sqlite3.Database, sqlite3.Statement>} db the database to initialize
 */
async function initDatabase(db) {
  const initScript = DB_INIT_SCRIPT;
  console.log(`Initializing database using init script ${initScript}`);
  
  // 确保路径正确，使用path.resolve确保绝对路径
  const scriptPath = path.resolve(process.cwd(), initScript);
  console.log(`Full script path: ${scriptPath}`);
  
  const sql = fs.readFileSync(scriptPath, 'utf8');
  
  // 将SQL脚本按分号分割，逐句执行
  // 过滤掉空行和纯注释行
  const statements = sql
    .split(';')
    .map(statement => statement.trim())
    .filter(statement => statement && !statement.startsWith('--'));
  
  console.log(`Executing ${statements.length} SQL statements...`);
  
  for (let i = 0; i < statements.length; i++) {
    try {
      await db.exec(statements[i]);
      console.log(`Statement ${i + 1} executed successfully.`);
    } catch (error) {
      console.error(`Error executing statement ${i + 1}:`, error);
      console.error(`Problematic statement: ${statements[i]}`);
      throw error;
    }
  }
  
  console.log("Database initialized successfully!");
}

// 新增：确保 articles 表结构兼容（缺列则添加）
async function ensureSchema(db) {
  // 如果 articles 表不存在，创建一份兼容结构
  const tables = await db.all(`SELECT name FROM sqlite_master WHERE type='table' AND name='articles'`);
  if (tables.length === 0) {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS articles (
        article_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        header_image TEXT,
        likes INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_draft INTEGER DEFAULT 0
      );
    `);
    console.log("Created articles table with is_draft column.");
    return;
  }

  // 如果已存在，检查列清单
  const cols = await db.all(`PRAGMA table_info(articles)`);
  const hasIsDraft = cols.some(c => c.name === 'is_draft');
  if (!hasIsDraft) {
    await db.exec(`ALTER TABLE articles ADD COLUMN is_draft INTEGER DEFAULT 0`);
    console.log("Added is_draft column to articles.");
  }

  // 新增：确保收藏表存在（兼容旧库）
  const favTables = await db.all(`SELECT name FROM sqlite_master WHERE type='table' AND name='article_favorites'`);
  if (favTables.length === 0) {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS article_favorites (
        favorite_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        article_id INTEGER NOT NULL REFERENCES articles(article_id) ON DELETE CASCADE,
        favorited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, article_id)
      );
    `);
    console.log("Created article_favorites table.");
  }
}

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
  await db.exec("PRAGMA foreign_keys = ON");

  // 自动迁移：确保必要列存在
  await ensureSchema(db);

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
  await db.exec(sql);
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

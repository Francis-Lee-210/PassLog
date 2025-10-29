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

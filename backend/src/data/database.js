import sqlite3 from "sqlite3";
import { Database, open } from "sqlite";
import fs from "fs";
// 修改数据库
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILENAME = process.env.DB_FILENAME ?? "project-database.db";
const DB_INIT_SCRIPT = process.env.DB_INIT_SCRIPT ?? "src/sql/init-db.sql";

/** @type Database<sqlite3.Database, sqlite3.Statement> */
let db;

/**
 * Opens the database if it's not already open, then returns it.
 *
 * @returns {Promise<Database<sqlite3.Database, sqlite3.Statement>>} the database
 */
// export async function getDatabase() {
//   if (!db) {
//     db = await openDatabase();
//   }
//   return db;
// }
export async function getDatabase() {
  if (!db) {
    db = await open({
      filename: DB_FILENAME,
      driver: sqlite3.Database
    });

    // 读取初始化 SQL 文件
    const initSqlPath = path.resolve(__dirname, "../sql/init-db.sql");
    const initSql = fs.readFileSync(initSqlPath, "utf-8");

    // 执行建表 SQL
    await db.exec(initSql);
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
  const dbFilename = process.env.DB_FILENAME ?? "project-database.db";
  const dbExists = fs.existsSync(dbFilename);
  const db = await open({
    filename: dbFilename,
    driver: sqlite3.Database
  });

  // Enable foreign keys
  await db.exec("PRAGMA foreign_keys = ON");

  if (!dbExists) {
    console.log(`Database ${dbFilename} doesn't exist.`);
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
  const initScript = process.env.DB_INIT_SCRIPT ?? "src/sql/init-db.sql";
  console.log(`Initializing database using init script ${initScript}`);

  // 构建完整的文件路径
  const scriptPath = path.join(__dirname, "..", initScript);
  console.log(`Full script path: ${scriptPath}`);

  const sql = fs.readFileSync(scriptPath).toString();
  await db.exec(sql);
  console.log("Database initialized successfully!");
}

import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

function ensureDbDir(filePath) {
  const dir = path.dirname(path.resolve(filePath));
  if (fs.existsSync(dir)) {
    return;
  }
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (err) {
    if (err?.code !== 'EEXIST') {
      throw err;
    }
  }
}

let db;

export function getDb() {
  if (!db) {
    const dbPath =
      process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'bazaar.db');
    ensureDbDir(dbPath);
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    migrate(db);
  }
  return db;
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      my_hero TEXT NOT NULL,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      overall_result TEXT CHECK (overall_result IS NULL OR overall_result IN ('win', 'loss')),
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS fights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      day INTEGER NOT NULL,
      fought_at TEXT NOT NULL DEFAULT (datetime('now')),
      enemy_hero TEXT NOT NULL,
      result TEXT NOT NULL CHECK (result IN ('win', 'loss')),
      UNIQUE (run_id, day)
    );

    CREATE INDEX IF NOT EXISTS idx_fights_run_id ON fights(run_id);
    CREATE INDEX IF NOT EXISTS idx_runs_active ON runs(is_active);
  `);
}

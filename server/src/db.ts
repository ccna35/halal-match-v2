
import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const dbPath = path.join(process.cwd(), "data.sqlite");
const firstTime = !fs.existsSync(dbPath);
export const db = new Database(dbPath);

if (firstTime) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      gender TEXT CHECK(gender IN ('male','female')) NOT NULL,
      bio TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      liker_id INTEGER NOT NULL,
      liked_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(liker_id, liked_id),
      FOREIGN KEY(liker_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(liked_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_a INTEGER NOT NULL,
      user_b INTEGER NOT NULL,
      matched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_a, user_b),
      FOREIGN KEY(user_a) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(user_b) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(match_id) REFERENCES matches(id) ON DELETE CASCADE,
      FOREIGN KEY(sender_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

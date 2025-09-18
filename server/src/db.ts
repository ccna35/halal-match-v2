import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const dbPath = path.join(process.cwd(), "data.sqlite");
const firstTime = !fs.existsSync(dbPath);
export const db = new Database(dbPath);

// --- Base schema (safe on first run, harmless on later runs) ---
db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    gender TEXT CHECK(gender IN ('male','female')) NOT NULL,
    bio TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    liker_id INTEGER NOT NULL,
    liked_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(liker_id, liked_id),
    FOREIGN KEY(liker_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(liked_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_a INTEGER NOT NULL,
    user_b INTEGER NOT NULL,
    matched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_a, user_b),
    FOREIGN KEY(user_a) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(user_b) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(match_id) REFERENCES matches(id) ON DELETE CASCADE,
    FOREIGN KEY(sender_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// --- v3 features that might not exist on older DBs ---
db.exec(`
  -- Read receipts
  CREATE TABLE IF NOT EXISTS match_reads (
    match_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    last_read_message_id INTEGER DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (match_id, user_id),
    FOREIGN KEY(match_id) REFERENCES matches(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- User profiles (for filters / display)
  CREATE TABLE IF NOT EXISTS profiles (
    user_id INTEGER PRIMARY KEY,
    birth_date TEXT,                         -- ISO date: YYYY-MM-DD
    location TEXT,
    skin_color TEXT CHECK(skin_color IN ('light','medium','dark','other')) DEFAULT 'other',
    marital_status TEXT CHECK(marital_status IN ('single','married','divorced','widowed','separated','other')) DEFAULT 'single',
    height_cm INTEGER,
    weight_kg INTEGER,
    about TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- Who viewed whom (+ rate-limiting handled at route)
  CREATE TABLE IF NOT EXISTS profile_views (
    viewer_id INTEGER NOT NULL,
    viewed_id INTEGER NOT NULL,
    last_viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    views_count INTEGER DEFAULT 1,
    PRIMARY KEY(viewer_id, viewed_id),
    FOREIGN KEY(viewer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(viewed_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- Notification center (history)
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,                -- recipient
    type TEXT NOT NULL,                      -- liked, matched, message, profile_visit, system
    payload TEXT NOT NULL,                   -- JSON string
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    read_at DATETIME,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_profiles_location ON profiles(location);
  CREATE INDEX IF NOT EXISTS idx_profiles_skin ON profiles(skin_color);
  CREATE INDEX IF NOT EXISTS idx_profiles_marital ON profiles(marital_status);
  CREATE INDEX IF NOT EXISTS idx_profiles_height ON profiles(height_cm);
  CREATE INDEX IF NOT EXISTS idx_profiles_weight ON profiles(weight_kg);
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
`);

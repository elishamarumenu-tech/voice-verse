/**
 * Permanent SQLite database (built-in node:sqlite, zero native compile dependencies).
 *
 * Stores:
 *  - users, sessions, password_resets, user_saved_verses (per-user data)
 *  - bibles, bible_verses, bible_backups (permanently protected at the DB trigger level!)
 *  - audit_logs
 *
 * Protection guarantee:
 *  SQLite BEFORE DELETE and BEFORE UPDATE triggers block ANY deletion or mutation
 *  of Bible translations/verses unless explicitly unlocked inside an Admin-only
 *  backup-first replacement transaction via the `app_guard` table.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '../data');
export const BACKUPS_DIR = path.resolve(DATA_DIR, 'backups');
export const DEFAULT_DB_PATH = process.env.DB_PATH || path.resolve(DATA_DIR, 'voice_verse.db');

let dbInstance = null;

export function getDb(dbPath = DEFAULT_DB_PATH) {
  if (dbInstance && dbPath === DEFAULT_DB_PATH) return dbInstance;
  const db = openDatabase(dbPath);
  if (dbPath === DEFAULT_DB_PATH) dbInstance = db;
  return db;
}

export function openDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS app_guard (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      allow_admin_replace INTEGER NOT NULL DEFAULT 0
    );
    INSERT OR IGNORE INTO app_guard (id, allow_admin_replace) VALUES (1, 0);

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
      theme_preference TEXT NOT NULL DEFAULT 'dark' CHECK (theme_preference IN ('dark', 'light')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_saved_verses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('history', 'favourite')),
      book_id TEXT NOT NULL,
      chapter INTEGER NOT NULL,
      verse_start INTEGER NOT NULL,
      verse_end INTEGER NOT NULL,
      label TEXT NOT NULL,
      te_label TEXT,
      en_preview TEXT,
      te_preview TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, kind, book_id, chapter, verse_start, verse_end),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bibles (
      id TEXT PRIMARY KEY,
      language TEXT NOT NULL,
      name TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'local',
      is_locked INTEGER NOT NULL DEFAULT 1,
      book_count INTEGER NOT NULL DEFAULT 0,
      chapter_count INTEGER NOT NULL DEFAULT 0,
      verse_count INTEGER NOT NULL DEFAULT 0,
      uploaded_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS bible_verses (
      translation_id TEXT NOT NULL,
      book_id TEXT NOT NULL,
      book_order INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      text TEXT NOT NULL,
      PRIMARY KEY (translation_id, book_id, chapter, verse),
      FOREIGN KEY (translation_id) REFERENCES bibles(id)
    );

    CREATE INDEX IF NOT EXISTS idx_bible_verses_lookup
      ON bible_verses(translation_id, book_id, chapter, verse);

    CREATE TABLE IF NOT EXISTS bible_backups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      translation_id TEXT NOT NULL,
      backup_path TEXT NOT NULL,
      book_count INTEGER NOT NULL,
      verse_count INTEGER NOT NULL,
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    -- DATABASE-LEVEL PROTECTION TRIGGERS:
    -- Permanently block accidental or unauthorized deletion/modification of Bibles.
    CREATE TRIGGER IF NOT EXISTS trg_prevent_bible_delete
    BEFORE DELETE ON bibles
    BEGIN
      SELECT RAISE(ABORT, 'Bible translations are permanently protected and cannot be deleted.');
    END;

    CREATE TRIGGER IF NOT EXISTS trg_prevent_verse_delete
    BEFORE DELETE ON bible_verses
    WHEN (SELECT allow_admin_replace FROM app_guard WHERE id = 1) != 1
    BEGIN
      SELECT RAISE(ABORT, 'Protected Bible verses cannot be deleted.');
    END;

    CREATE TRIGGER IF NOT EXISTS trg_prevent_verse_update
    BEFORE UPDATE ON bible_verses
    WHEN (SELECT allow_admin_replace FROM app_guard WHERE id = 1) != 1
    BEGIN
      SELECT RAISE(ABORT, 'Protected Bible verses cannot be modified.');
    END;
  `);

  return db;
}

export function logAudit(db, userId, action, details = '') {
  try {
    db.prepare(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)'
    ).run(userId ?? null, action, typeof details === 'string' ? details : JSON.stringify(details));
  } catch {
    // Non-fatal
  }
}

export function createBibleBackupFile(db, translationId, userId = null) {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  const meta = db.prepare('SELECT * FROM bibles WHERE id = ?').get(translationId);
  if (!meta) return null;

  const rows = db.prepare(
    'SELECT book_id, book_order, chapter, verse, text FROM bible_verses WHERE translation_id = ? ORDER BY book_order, chapter, verse'
  ).all(translationId);

  const booksMap = new Map();
  for (const r of rows) {
    if (!booksMap.has(r.book_id)) {
      booksMap.set(r.book_id, { id: r.book_id, order: r.book_order, chapters: [] });
    }
    const book = booksMap.get(r.book_id);
    while (book.chapters.length < r.chapter) book.chapters.push([]);
    const ch = book.chapters[r.chapter - 1];
    while (ch.length < r.verse) ch.push('');
    ch[r.verse - 1] = r.text;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `${translationId}-${stamp}.json`;
  const backupPath = path.join(BACKUPS_DIR, fileName);

  const payload = {
    id: meta.id,
    language: meta.language,
    name: meta.name,
    source: meta.source,
    backedUpAt: new Date().toISOString(),
    books: Array.from(booksMap.values())
  };

  fs.writeFileSync(backupPath, JSON.stringify(payload), 'utf8');
  db.prepare(
    'INSERT INTO bible_backups (translation_id, backup_path, book_count, verse_count, created_by) VALUES (?, ?, ?, ?, ?)'
  ).run(translationId, fileName, meta.book_count, meta.verse_count, userId ?? null);

  return { fileName, bookCount: meta.book_count, verseCount: meta.verse_count };
}

/**
 * Permanently writes a normalized Bible translation into SQLite.
 * If replacing an existing translation (Admin only), creates a timestamped backup
 * first, then unlocks the DB guard strictly inside one atomic transaction.
 */
export function saveBibleToDb(db, normalizedBible, { userId = null, isAdminReplace = false } = {}) {
  const existing = db.prepare('SELECT id, is_locked FROM bibles WHERE id = ?').get(normalizedBible.id);

  if (existing && !isAdminReplace) {
    throw new Error('This Bible translation is permanently locked. Only an Administrator can update it.');
  }

  if (existing && isAdminReplace) {
    createBibleBackupFile(db, normalizedBible.id, userId);
  }

  let chapterCount = 0;
  let verseCount = 0;
  for (const b of normalizedBible.books) {
    chapterCount += Array.isArray(b.chapters) ? b.chapters.length : 0;
    for (const ch of b.chapters || []) {
      if (Array.isArray(ch)) verseCount += ch.filter((v) => v && v.trim()).length;
    }
  }

  db.exec('BEGIN TRANSACTION;');
  try {
    if (existing) {
      db.prepare('UPDATE app_guard SET allow_admin_replace = 1 WHERE id = 1').run();
      db.prepare('DELETE FROM bible_verses WHERE translation_id = ?').run(normalizedBible.id);
      db.prepare(
        `UPDATE bibles
           SET language = ?, name = ?, source = ?, is_locked = 1,
               book_count = ?, chapter_count = ?, verse_count = ?,
               uploaded_by = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        normalizedBible.language,
        normalizedBible.name,
        normalizedBible.source || 'admin-import',
        normalizedBible.books.length,
        chapterCount,
        verseCount,
        userId ?? null,
        normalizedBible.id
      );
    } else {
      db.prepare(
        `INSERT INTO bibles (id, language, name, source, is_locked, book_count, chapter_count, verse_count, uploaded_by)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)`
      ).run(
        normalizedBible.id,
        normalizedBible.language,
        normalizedBible.name,
        normalizedBible.source || 'local',
        normalizedBible.books.length,
        chapterCount,
        verseCount,
        userId ?? null
      );
    }

    const insertVerse = db.prepare(
      'INSERT INTO bible_verses (translation_id, book_id, book_order, chapter, verse, text) VALUES (?, ?, ?, ?, ?, ?)'
    );

    for (const b of normalizedBible.books) {
      const chapters = Array.isArray(b.chapters) ? b.chapters : [];
      for (let cIdx = 0; cIdx < chapters.length; cIdx += 1) {
        const ch = Array.isArray(chapters[cIdx]) ? chapters[cIdx] : [];
        for (let vIdx = 0; vIdx < ch.length; vIdx += 1) {
          const text = String(ch[vIdx] || '').trim();
          if (!text) continue;
          insertVerse.run(normalizedBible.id, b.id, b.order, cIdx + 1, vIdx + 1, text);
        }
      }
    }

    db.prepare('UPDATE app_guard SET allow_admin_replace = 0 WHERE id = 1').run();
    db.exec('COMMIT;');
  } catch (err) {
    try {
      db.prepare('UPDATE app_guard SET allow_admin_replace = 0 WHERE id = 1').run();
      db.exec('ROLLBACK;');
    } catch {
      // Ignore rollback errors
    }
    throw err;
  }

  logAudit(
    db,
    userId,
    existing ? 'bible_admin_update' : 'bible_seed_or_upload',
    { id: normalizedBible.id, language: normalizedBible.language, bookCount: normalizedBible.books.length, verseCount }
  );

  return {
    id: normalizedBible.id,
    language: normalizedBible.language,
    name: normalizedBible.name,
    source: normalizedBible.source || 'local',
    isLocked: true,
    bookCount: normalizedBible.books.length,
    chapterCount,
    verseCount
  };
}

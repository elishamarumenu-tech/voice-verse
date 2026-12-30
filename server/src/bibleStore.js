/**
 * Permanent Bible Store backed by SQLite (server/data/voice_verse.db) with
 * database-level immutability triggers, automatic backups, and an in-memory
 * inverted index for instant Telugu/English spoken verse auto-detection.
 *
 * Preserves full compatibility with all existing Voice Verse APIs.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BIBLE_BOOKS, BOOKS_BY_ID } from '../../shared/books.js';
import { formatReference } from '../../shared/parser.js';
import { createBibleBackupFile, getDb, saveBibleToDb } from './db.js';
import { verseMatcher } from './verseMatcher.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BIBLES_DIR = path.resolve(__dirname, '../data/bibles');

class BibleStore {
  constructor() {
    this.translations = new Map(); // id -> { meta, data, bookMap }
    this.loaded = false;
  }

  async loadAll() {
    const db = getDb();
    await fs.mkdir(BIBLES_DIR, { recursive: true });

    // 1. Auto-seed any JSON Bible files on disk that aren't permanently in SQLite yet
    const entries = await fs.readdir(BIBLES_DIR);
    for (const file of entries) {
      if (!file.endsWith('.json')) continue;
      const fullPath = path.join(BIBLES_DIR, file);
      try {
        const raw = (await fs.readFile(fullPath, 'utf8')).replace(/^\uFEFF/, '');
        const data = JSON.parse(raw);
        if (!data || !Array.isArray(data.books) || !data.id) continue;

        const existing = db.prepare('SELECT id FROM bibles WHERE id = ?').get(data.id);
        if (!existing) {
          saveBibleToDb(db, data, { userId: null, isAdminReplace: false });
          createBibleBackupFile(db, data.id, null);
          console.log(`Seeded permanent Bible "${data.id}" into SQLite with backup & lock.`);
        }
      } catch (err) {
        console.error(`Failed to seed Bible file ${file}:`, err.message);
      }
    }

    // 2. Load ALL translations strictly from the permanent SQLite database
    this._reloadFromDb(db);
    this.loaded = true;
    return this.listTranslations();
  }

  _reloadFromDb(db = getDb()) {
    this.translations.clear();
    const metas = db.prepare('SELECT * FROM bibles ORDER BY language, id').all();
    const allIndexRows = [];

    for (const m of metas) {
      const rows = db.prepare(
        'SELECT book_id, book_order, chapter, verse, text FROM bible_verses WHERE translation_id = ? ORDER BY book_order, chapter, verse'
      ).all(m.id);

      const bookMap = new Map();
      const booksArr = [];
      for (const r of rows) {
        let book = bookMap.get(r.book_id);
        if (!book) {
          const canon = BOOKS_BY_ID.get(r.book_id);
          book = {
            id: r.book_id,
            order: r.book_order,
            name: m.language === 'te' ? (canon?.teName || r.book_id) : (canon?.name || r.book_id),
            chapters: []
          };
          bookMap.set(r.book_id, book);
          booksArr.push(book);
        }
        while (book.chapters.length < r.chapter) book.chapters.push([]);
        const ch = book.chapters[r.chapter - 1];
        while (ch.length < r.verse) ch.push('');
        ch[r.verse - 1] = r.text;

        allIndexRows.push({
          translation_id: m.id,
          language: m.language,
          book_id: r.book_id,
          chapter: r.chapter,
          verse: r.verse,
          text: r.text
        });
      }

      this.translations.set(m.id, {
        meta: {
          id: m.id,
          language: m.language,
          name: m.name,
          source: m.source,
          isLocked: Boolean(m.is_locked),
          bookCount: m.book_count,
          chapterCount: m.chapter_count,
          verseCount: m.verse_count,
          importedAt: m.updated_at || m.created_at
        },
        data: { id: m.id, language: m.language, name: m.name, books: booksArr },
        bookMap
      });
    }

    // 3. Build high-speed Telugu + English inverted index for spoken verse auto-detection
    verseMatcher.buildIndex(allIndexRows);
  }

  /**
   * Saves or updates a Bible translation permanently in SQLite (Admin only).
   * Always creates a backup snapshot before replacing existing verses.
   */
  async saveTranslation(normalizedBible, { userId = null, isAdminReplace = true } = {}) {
    const db = getDb();
    const meta = saveBibleToDb(db, normalizedBible, { userId, isAdminReplace });
    createBibleBackupFile(db, normalizedBible.id, userId);

    // Reload memory cache + spoken verse search index immediately
    this._reloadFromDb(db);
    return meta;
  }

  listBackups() {
    const db = getDb();
    return db.prepare(
      `SELECT b.id, b.translation_id AS translationId, b.backup_path AS backupPath,
              b.book_count AS bookCount, b.verse_count AS verseCount,
              b.created_at AS createdAt, u.email AS createdByEmail
         FROM bible_backups b
         LEFT JOIN users u ON u.id = b.created_by
        ORDER BY b.id DESC
        LIMIT 50`
    ).all();
  }

  createManualBackup(translationId, userId = null) {
    const db = getDb();
    return createBibleBackupFile(db, translationId, userId);
  }

  listTranslations() {
    return Array.from(this.translations.values()).map((t) => t.meta);
  }

  getDefaultTranslation(language) {
    // Prefer admin-uploaded translation if present, otherwise default
    for (const t of this.translations.values()) {
      if (t.meta.language === language) return t;
    }
    return null;
  }

  hasLanguage(language) {
    return this.getDefaultTranslation(language) !== null;
  }

  getVerseCount(bookId, chapter, preferredLang = 'en') {
    const preferred = this.getDefaultTranslation(preferredLang) ||
      this.getDefaultTranslation('en') ||
      this.getDefaultTranslation('te') ||
      Array.from(this.translations.values())[0];
    if (!preferred) return null;
    const book = preferred.bookMap.get(bookId);
    if (!book) return null;
    const ch = book.chapters?.[chapter - 1];
    return Array.isArray(ch) ? ch.length : null;
  }

  getBooksCatalog() {
    const enTr = this.getDefaultTranslation('en');
    const teTr = this.getDefaultTranslation('te');

    return BIBLE_BOOKS.map((b) => {
      const enBook = enTr?.bookMap.get(b.id);
      const teBook = teTr?.bookMap.get(b.id);
      const chapterVerseCounts = (enBook?.chapters || teBook?.chapters || []).map((ch) =>
        Array.isArray(ch) ? ch.length : 0
      );

      return {
        id: b.id,
        order: b.order,
        testament: b.testament,
        name: b.name,
        teName: teBook?.name || b.teName,
        chapters: chapterVerseCounts.length || b.chapters,
        chapterVerseCounts,
        availableEn: Boolean(enBook),
        availableTe: Boolean(teBook)
      };
    });
  }

  getVersePayload(bookId, chapter, verseStart = 1, verseEnd = verseStart) {
    const bookMeta = BOOKS_BY_ID.get(bookId);
    if (!bookMeta) return null;

    const chNum = Math.max(1, parseInt(chapter, 10) || 1);
    const enTr = this.getDefaultTranslation('en');
    const teTr = this.getDefaultTranslation('te');

    const enCh = enTr?.bookMap.get(bookId)?.chapters?.[chNum - 1] || null;
    const teCh = teTr?.bookMap.get(bookId)?.chapters?.[chNum - 1] || null;
    const maxVerse = Math.max(enCh?.length || 0, teCh?.length || 0);
    if (maxVerse === 0) return null;

    const start = Math.min(Math.max(1, parseInt(verseStart, 10) || 1), maxVerse);
    const end = Math.min(Math.max(start, parseInt(verseEnd, 10) || start), maxVerse);

    const verses = [];
    for (let v = start; v <= end; v += 1) {
      verses.push({
        number: v,
        en: enCh?.[v - 1] || null,
        te: teCh?.[v - 1] || null
      });
    }

    const reference = {
      bookId,
      bookName: bookMeta.name,
      teName: teTr?.bookMap.get(bookId)?.name || bookMeta.teName,
      chapter: chNum,
      verseStart: start,
      verseEnd: end
    };

    return {
      reference,
      label: formatReference(reference, { language: 'en' }),
      teLabel: formatReference(reference, { language: 'te' }),
      translationEn: enTr?.meta.name || null,
      translationTe: teTr?.meta.name || null,
      chapterVerseCount: maxVerse,
      verses
    };
  }

  getChapterVerses(bookId, chapter) {
    const bookMeta = BOOKS_BY_ID.get(bookId);
    if (!bookMeta) return null;
    const chNum = parseInt(chapter, 10);
    const enTr = this.getDefaultTranslation('en');
    const teTr = this.getDefaultTranslation('te');
    const enCh = enTr?.bookMap.get(bookId)?.chapters?.[chNum - 1] || null;
    const teCh = teTr?.bookMap.get(bookId)?.chapters?.[chNum - 1] || null;
    const maxVerse = Math.max(enCh?.length || 0, teCh?.length || 0);
    if (maxVerse === 0) return null;

    const verses = [];
    for (let v = 1; v <= maxVerse; v += 1) {
      verses.push({
        number: v,
        en: enCh?.[v - 1] || null,
        te: teCh?.[v - 1] || null
      });
    }

    return {
      bookId,
      bookName: bookMeta.name,
      teName: teTr?.bookMap.get(bookId)?.name || bookMeta.teName,
      chapter: chNum,
      verses
    };
  }

  stepVerse(reference, delta = 1) {
    if (!reference) {
      return this.getVersePayload('GEN', 1, 1, 1);
    }
    const { bookId, chapter, verseStart, verseEnd } = reference;
    const anchor = delta >= 0 ? (verseEnd || verseStart || 1) : (verseStart || 1);
    const targetVerse = anchor + delta;
    const maxVerse = this.getVerseCount(bookId, chapter);

    if (maxVerse && targetVerse >= 1 && targetVerse <= maxVerse) {
      return this.getVersePayload(bookId, chapter, targetVerse, targetVerse);
    }

    const bookMeta = BOOKS_BY_ID.get(bookId);
    if (!bookMeta) return this.getVersePayload(bookId, chapter, verseStart, verseEnd);

    if (delta > 0) {
      if (chapter < bookMeta.chapters) {
        return this.getVersePayload(bookId, chapter + 1, 1, 1);
      }
      const nextBook = BIBLE_BOOKS.find((b) => b.order === bookMeta.order + 1);
      if (nextBook) return this.getVersePayload(nextBook.id, 1, 1, 1);
      return this.getVersePayload(bookId, chapter, maxVerse, maxVerse);
    }
    if (chapter > 1) {
      const prevMax = this.getVerseCount(bookId, chapter - 1) || 1;
      return this.getVersePayload(bookId, chapter - 1, prevMax, prevMax);
    }
    const prevBook = BIBLE_BOOKS.find((b) => b.order === bookMeta.order - 1);
    if (prevBook) {
      const prevMax = this.getVerseCount(prevBook.id, prevBook.chapters) || 1;
      return this.getVersePayload(prevBook.id, prevBook.chapters, prevMax, prevMax);
    }
    return this.getVersePayload(bookId, 1, 1, 1);
  }

  searchText(query, { lang = 'all', limit = 30 } = {}) {
    const q = String(query || '').trim().toLowerCase();
    if (q.length < 2) return [];

    const targets = [];
    if (lang === 'all' || lang === 'en') {
      const en = this.getDefaultTranslation('en');
      if (en) targets.push({ tr: en, lang: 'en' });
    }
    if (lang === 'all' || lang === 'te') {
      const te = this.getDefaultTranslation('te');
      if (te) targets.push({ tr: te, lang: 'te' });
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const results = [];
    const seen = new Set();

    for (const { tr, lang: tLang } of targets) {
      for (const book of tr.data.books) {
        const bookMeta = BOOKS_BY_ID.get(book.id);
        for (let cIdx = 0; cIdx < book.chapters.length; cIdx += 1) {
          const ch = book.chapters[cIdx];
          if (!Array.isArray(ch)) continue;
          for (let vIdx = 0; vIdx < ch.length; vIdx += 1) {
            const text = ch[vIdx];
            if (!text) continue;
            const lower = text.toLowerCase();
            if (terms.every((term) => lower.includes(term))) {
              const key = `${book.id}:${cIdx + 1}:${vIdx + 1}`;
              if (seen.has(key)) continue;
              seen.add(key);

              const payload = this.getVersePayload(book.id, cIdx + 1, vIdx + 1, vIdx + 1);
              if (payload) {
                results.push({
                  ...payload,
                  matchedLang: tLang,
                  bookOrder: bookMeta?.order || 0
                });
              }
              if (results.length >= limit) return results;
            }
          }
        }
      }
    }

    return results;
  }

  /**
   * Automatic spoken Telugu/English Bible verse detector.
   * Returns enriched verse payloads for best match + alternatives.
   */
  matchSpokenVerse(spokenText, { language = 'auto', limit = 6 } = {}) {
    const rawResult = verseMatcher.match(spokenText, { language, limit });
    const enrich = (item) => {
      if (!item) return null;
      const payload = this.getVersePayload(item.bookId, item.chapter, item.verse, item.verse);
      if (!payload) return null;
      return {
        ...payload,
        score: item.score,
        exact: item.exact,
        matchedTokens: item.matchedTokens,
        matchedLang: item.lang
      };
    };

    const best = enrich(rawResult.best);
    const alternatives = rawResult.alternatives.map(enrich).filter(Boolean);

    return {
      query: rawResult.query,
      lang: rawResult.lang,
      matchType: best ? rawResult.matchType : 'none',
      confidence: rawResult.confidence,
      best,
      alternatives
    };
  }
}

export const bibleStore = new BibleStore();

/**
 * Loads normalized per-translation Bible JSON files from server/data/bibles/.
 * Aligns English and Telugu translations cleanly by canonical bookId, chapter, and verse.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BIBLE_BOOKS, BOOKS_BY_ID } from '../../shared/books.js';
import { formatReference } from '../../shared/parser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BIBLES_DIR = path.resolve(__dirname, '../data/bibles');

class BibleStore {
  constructor() {
    this.translations = new Map(); // id -> { meta, bookMap: Map<bookId, book> }
    this.loaded = false;
  }

  async loadAll() {
    await fs.mkdir(BIBLES_DIR, { recursive: true });
    const entries = await fs.readdir(BIBLES_DIR);
    this.translations.clear();

    for (const file of entries) {
      if (!file.endsWith('.json')) continue;
      const fullPath = path.join(BIBLES_DIR, file);
      try {
        const raw = (await fs.readFile(fullPath, 'utf8')).replace(/^\uFEFF/, '');
        const data = JSON.parse(raw);
        if (!data || !Array.isArray(data.books)) continue;
        this._register(data, file);
      } catch (err) {
        console.error(`Failed to load Bible file ${file}:`, err.message);
      }
    }

    this.loaded = true;
    return this.listTranslations();
  }

  _register(data, fileName = `${data.id}.json`) {
    const bookMap = new Map();
    let chapterCount = 0;
    let verseCount = 0;

    for (const b of data.books) {
      bookMap.set(b.id, b);
      chapterCount += Array.isArray(b.chapters) ? b.chapters.length : 0;
      if (Array.isArray(b.chapters)) {
        for (const ch of b.chapters) {
          if (Array.isArray(ch)) verseCount += ch.filter(Boolean).length;
        }
      }
    }

    const meta = {
      id: data.id,
      language: data.language || 'en',
      name: data.name || data.id,
      source: data.source || 'local',
      fileName,
      bookCount: data.books.length,
      chapterCount,
      verseCount,
      importedAt: data.importedAt || null
    };

    this.translations.set(data.id, { meta, data, bookMap });
    return meta;
  }

  async saveTranslation(normalizedBible) {
    await fs.mkdir(BIBLES_DIR, { recursive: true });
    const fileName = `${normalizedBible.id}.json`;
    const filePath = path.join(BIBLES_DIR, fileName);
    await fs.writeFile(filePath, JSON.stringify(normalizedBible), 'utf8');
    return this._register(normalizedBible, fileName);
  }

  listTranslations() {
    return Array.from(this.translations.values()).map((t) => t.meta);
  }

  getDefaultTranslation(language) {
    for (const t of this.translations.values()) {
      if (t.meta.language === language) return t;
    }
    return null;
  }

  hasLanguage(language) {
    return this.getDefaultTranslation(language) !== null;
  }

  getTranslationByIdOrLang(idOrLang) {
    if (!idOrLang) return null;
    if (this.translations.has(idOrLang)) return this.translations.get(idOrLang);
    return this.getDefaultTranslation(idOrLang);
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

  /**
   * Builds a rich synchronized verse payload containing EN and/or TE text aligned by verse number.
   */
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

  /**
   * Moves forward or backward by one verse (crossing chapter and book boundaries smoothly).
   */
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
      // Next chapter
      if (chapter < bookMeta.chapters) {
        return this.getVersePayload(bookId, chapter + 1, 1, 1);
      }
      // Next book
      const nextBook = BIBLE_BOOKS.find((b) => b.order === bookMeta.order + 1);
      if (nextBook) return this.getVersePayload(nextBook.id, 1, 1, 1);
      return this.getVersePayload(bookId, chapter, maxVerse, maxVerse);
    } else {
      // Previous chapter
      if (chapter > 1) {
        const prevMax = this.getVerseCount(bookId, chapter - 1) || 1;
        return this.getVersePayload(bookId, chapter - 1, prevMax, prevMax);
      }
      // Previous book
      const prevBook = BIBLE_BOOKS.find((b) => b.order === bookMeta.order - 1);
      if (prevBook) {
        const prevMax = this.getVerseCount(prevBook.id, prevBook.chapters) || 1;
        return this.getVersePayload(prevBook.id, prevBook.chapters, prevMax, prevMax);
      }
      return this.getVersePayload(bookId, 1, 1, 1);
    }
  }

  /**
   * Keyword full-text search across loaded translations (EN and/or TE).
   */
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
}

export const bibleStore = new BibleStore();

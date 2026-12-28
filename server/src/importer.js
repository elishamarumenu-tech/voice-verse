/**
 * Bible JSON importer & schema normalizer.
 * Used by both the CLI script (server/scripts/import-bible.js) and the
 * REST upload endpoints (server/src/routes/import.js).
 *
 * Strictly transforms user-supplied JSON — never generates or invents verse text.
 *
 * Supported input schemas:
 *  1. "array-of-chapters":  [{ name|abbrev|book, chapters: [[v1, v2, ...], ...] }]
 *     (matches thiagobodruk/bible JSON files like en_kjv.json, te_*.json)
 *  2. "books-objects":      { books: [{ name|id, chapters: [{ chapter|num, verses: [{ verse|num, text }] }] }] }
 *     or top-level array of the same shape
 *  3. "nested-map":         { "Genesis": { "1": { "1": "..." } } }
 *     (also supports numeric/array chapters inside book keys)
 *  4. "flat-verses":        [{ book|b|bookName, chapter|c, verse|v, text|t }]
 *     (or { verses: [...] } wrapper)
 */
import { BIBLE_BOOKS, BOOKS_BY_ID, BOOKS_BY_ORDER } from '../../shared/books.js';
import { matchBook } from '../../shared/parser.js';

function cleanVerseText(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim();
}

function resolveBookMeta(identifier, indexHint = null) {
  if (identifier !== undefined && identifier !== null) {
    const str = String(identifier).trim();

    // Direct 3-letter OSIS ID match
    const upper = str.toUpperCase();
    if (BOOKS_BY_ID.has(upper)) {
      return { book: BOOKS_BY_ID.get(upper), confidence: 1, matchedBy: 'id' };
    }

    // Numeric book index (1..66)
    if (/^\d+$/.test(str)) {
      const num = parseInt(str, 10);
      if (BOOKS_BY_ORDER.has(num)) {
        return { book: BOOKS_BY_ORDER.get(num), confidence: 1, matchedBy: 'order' };
      }
    }

    // Name/alias match (English & Telugu)
    const matches = matchBook(str, { limit: 1 });
    if (matches.length > 0 && matches[0].score >= 0.72) {
      return { book: matches[0].book, confidence: matches[0].score, matchedBy: matches[0].exact ? 'name' : 'fuzzy' };
    }
  }

  // Fallback to canonical book order when importing a 66-book ordered array
  if (indexHint !== null && indexHint >= 0 && indexHint < 66) {
    return { book: BOOKS_BY_ORDER.get(indexHint + 1), confidence: 0.75, matchedBy: 'position' };
  }

  return null;
}

function detectSchema(data) {
  if (!data) throw new Error('Empty JSON payload.');

  // Unwrap common containers
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    if (Array.isArray(data.books)) return { schema: 'books-wrapper', payload: data.books };
    if (Array.isArray(data.verses)) return { schema: 'flat-verses', payload: data.verses };
    if (Array.isArray(data.bible)) return { schema: 'bible-array-wrapper', payload: data.bible };
    if (data.bible && typeof data.bible === 'object') return { schema: 'nested-map', payload: data.bible };
    return { schema: 'nested-map', payload: data };
  }

  if (Array.isArray(data)) {
    if (data.length === 0) throw new Error('JSON array is empty.');
    const first = data[0];
    if (first && typeof first === 'object') {
      if (Array.isArray(first.chapters)) {
        if (first.chapters.length === 0 || Array.isArray(first.chapters[0])) {
          return { schema: 'array-of-chapters', payload: data };
        }
        return { schema: 'books-objects', payload: data };
      }
      if (
        ('text' in first || 't' in first) &&
        ('chapter' in first || 'c' in first) &&
        ('verse' in first || 'v' in first)
      ) {
        return { schema: 'flat-verses', payload: data };
      }
    }
  }

  throw new Error('Unrecognized Bible JSON schema. Supported: array-of-chapters, books-objects, nested-map, flat-verses.');
}

function extractChaptersFromEntry(entry) {
  // chapters: string[][]
  if (Array.isArray(entry.chapters) && (entry.chapters.length === 0 || Array.isArray(entry.chapters[0]))) {
    return entry.chapters.map((ch) => (Array.isArray(ch) ? ch.map(cleanVerseText) : []));
  }

  // chapters: [{ chapter, verses: [{ verse, text }] }]
  if (Array.isArray(entry.chapters)) {
    const map = new Map();
    let maxCh = 0;
    for (const chObj of entry.chapters) {
      const chNum = parseInt(chObj.chapter ?? chObj.number ?? chObj.num ?? (maxCh + 1), 10);
      if (!Number.isFinite(chNum) || chNum < 1) continue;
      maxCh = Math.max(maxCh, chNum);

      const verseList = chObj.verses;
      const verses = [];
      if (Array.isArray(verseList)) {
        for (let i = 0; i < verseList.length; i += 1) {
          const v = verseList[i];
          if (typeof v === 'string') {
            verses[i] = cleanVerseText(v);
          } else if (v && typeof v === 'object') {
            const vNum = parseInt(v.verse ?? v.number ?? v.num ?? (i + 1), 10);
            if (Number.isFinite(vNum) && vNum >= 1) {
              verses[vNum - 1] = cleanVerseText(v.text ?? v.t ?? '');
            }
          }
        }
      } else if (verseList && typeof verseList === 'object') {
        for (const [k, val] of Object.entries(verseList)) {
          const vNum = parseInt(k, 10);
          if (Number.isFinite(vNum) && vNum >= 1) {
            verses[vNum - 1] = cleanVerseText(typeof val === 'string' ? val : val?.text ?? '');
          }
        }
      }
      map.set(chNum, Array.from({ length: verses.length }, (_, idx) => verses[idx] ?? ''));
    }

    const out = [];
    for (let c = 1; c <= maxCh; c += 1) out.push(map.get(c) || []);
    return out;
  }

  return [];
}

/**
 * Normalizes any supported Bible JSON into Voice Verse's canonical format.
 * Returns { bible, report }.
 */
export function normalizeBibleJson(rawData, metadata = {}) {
  const {
    id = 'custom',
    language = 'te',
    name = 'Imported Bible',
    source = 'user-import'
  } = metadata;

  const { schema, payload } = detectSchema(rawData);
  const warnings = [];
  const unmatchedBooks = [];
  const bookMap = new Map(); // bookId -> { id, order, name, sourceName, chapters: string[][] }

  const putBook = (meta, sourceName, chapters) => {
    if (!meta) {
      unmatchedBooks.push(sourceName);
      return;
    }
    const existing = bookMap.get(meta.book.id);
    if (existing) {
      warnings.push(`Duplicate entry for ${meta.book.name} ("${sourceName}"); keeping first.`);
      return;
    }
    bookMap.set(meta.book.id, {
      id: meta.book.id,
      order: meta.book.order,
      name: language === 'te' ? (sourceName || meta.book.teName) : meta.book.name,
      englishName: meta.book.name,
      teName: meta.book.teName,
      matchedBy: meta.matchedBy,
      chapters
    });
  };

  if (schema === 'array-of-chapters' || schema === 'books-objects' || schema === 'books-wrapper' || schema === 'bible-array-wrapper') {
    const isFullOrdered = payload.length === 66;
    for (let i = 0; i < payload.length; i += 1) {
      const entry = payload[i];
      const chapters = extractChaptersFromEntry(entry);
      const rawName = entry.name ?? entry.book ?? entry.title ?? entry.id ?? entry.abbrev ?? `Book ${i + 1}`;
      let meta = resolveBookMeta(entry.id ?? entry.code, null);
      if (!meta) meta = resolveBookMeta(entry.name ?? entry.book ?? entry.title, null);
      if (!meta) meta = resolveBookMeta(entry.abbrev, isFullOrdered ? i : null);
      if (!meta && isFullOrdered) meta = resolveBookMeta(null, i);

      // Guard for 66-book ordered Bibles: if a fuzzy name match landed on a book that is already
      // occupied or whose chapter count disagrees with the canonical position, trust position.
      if (isFullOrdered && meta && meta.matchedBy === 'fuzzy') {
        const expected = resolveBookMeta(null, i);
        if (expected && chapters.length === expected.book.chapters && meta.book.id !== expected.book.id) {
          meta = expected;
        }
      }

      putBook(meta, String(rawName), chapters);
    }
  } else if (schema === 'nested-map') {
    const entries = Object.entries(payload);
    const isFullOrdered = entries.length === 66;
    for (let i = 0; i < entries.length; i += 1) {
      const [bookKey, chObj] = entries[i];
      const meta = resolveBookMeta(bookKey, isFullOrdered ? i : null);
      let chapters = [];

      if (Array.isArray(chObj)) {
        chapters = chObj.map((c) => {
          if (Array.isArray(c)) return c.map(cleanVerseText);
          if (c && typeof c === 'object') {
            const vEntries = Object.entries(c)
              .map(([k, v]) => [parseInt(k, 10), cleanVerseText(typeof v === 'string' ? v : v?.text ?? '')])
              .filter(([n]) => Number.isFinite(n) && n >= 1)
              .sort((a, b) => a[0] - b[0]);
            const maxV = vEntries.length ? vEntries[vEntries.length - 1][0] : 0;
            const arr = new Array(maxV).fill('');
            for (const [n, txt] of vEntries) arr[n - 1] = txt;
            return arr;
          }
          return [];
        });
      } else if (chObj && typeof chObj === 'object') {
        const chEntries = Object.entries(chObj)
          .map(([k, val]) => [parseInt(k, 10), val])
          .filter(([n]) => Number.isFinite(n) && n >= 1)
          .sort((a, b) => a[0] - b[0]);
        const maxCh = chEntries.length ? chEntries[chEntries.length - 1][0] : 0;
        chapters = new Array(maxCh).fill(null).map(() => []);
        for (const [chNum, vObj] of chEntries) {
          if (Array.isArray(vObj)) {
            chapters[chNum - 1] = vObj.map(cleanVerseText);
          } else if (vObj && typeof vObj === 'object') {
            const vEntries = Object.entries(vObj)
              .map(([k, val]) => [parseInt(k, 10), cleanVerseText(typeof val === 'string' ? val : val?.text ?? '')])
              .filter(([n]) => Number.isFinite(n) && n >= 1)
              .sort((a, b) => a[0] - b[0]);
            const maxV = vEntries.length ? vEntries[vEntries.length - 1][0] : 0;
            const arr = new Array(maxV).fill('');
            for (const [n, txt] of vEntries) arr[n - 1] = txt;
            chapters[chNum - 1] = arr;
          }
        }
      }

      putBook(meta, bookKey, chapters);
    }
  } else if (schema === 'flat-verses') {
    const grouped = new Map(); // bookId -> { meta, sourceName, chMap: Map<ch, Map<v, text>> }
    for (const row of payload) {
      const bookKey = row.book ?? row.bookName ?? row.book_name ?? row.b;
      const chNum = parseInt(row.chapter ?? row.c, 10);
      const vNum = parseInt(row.verse ?? row.v, 10);
      const text = cleanVerseText(row.text ?? row.t ?? '');
      if (!bookKey || !Number.isFinite(chNum) || !Number.isFinite(vNum)) continue;

      const meta = resolveBookMeta(bookKey, null);
      if (!meta) {
        if (!unmatchedBooks.includes(String(bookKey))) unmatchedBooks.push(String(bookKey));
        continue;
      }

      let bucket = grouped.get(meta.book.id);
      if (!bucket) {
        bucket = { meta, sourceName: String(bookKey), chMap: new Map() };
        grouped.set(meta.book.id, bucket);
      }
      if (!bucket.chMap.has(chNum)) bucket.chMap.set(chNum, new Map());
      bucket.chMap.get(chNum).set(vNum, text);
    }

    for (const bucket of grouped.values()) {
      const maxCh = Math.max(...bucket.chMap.keys());
      const chapters = [];
      for (let c = 1; c <= maxCh; c += 1) {
        const vMap = bucket.chMap.get(c);
        if (!vMap) {
          chapters.push([]);
          continue;
        }
        const maxV = Math.max(...vMap.keys());
        const arr = new Array(maxV).fill('');
        for (const [v, txt] of vMap.entries()) arr[v - 1] = txt;
        chapters.push(arr);
      }
      putBook(bucket.meta, bucket.sourceName, chapters);
    }
  }

  const books = Array.from(bookMap.values()).sort((a, b) => a.order - b.order);
  let chapterCount = 0;
  let verseCount = 0;

  for (const b of books) {
    chapterCount += b.chapters.length;
    for (const ch of b.chapters) {
      for (const v of ch) {
        if (v && v.length > 0) verseCount += 1;
      }
    }
  }

  const presentIds = new Set(books.map((b) => b.id));
  const missingBooks = BIBLE_BOOKS.filter((b) => !presentIds.has(b.id)).map((b) => b.name);

  if (unmatchedBooks.length > 0) {
    warnings.push(`${unmatchedBooks.length} unrecognized book name(s): ${unmatchedBooks.slice(0, 5).join(', ')}`);
  }
  if (missingBooks.length > 0 && missingBooks.length < 66) {
    warnings.push(`${missingBooks.length} canonical book(s) missing: ${missingBooks.slice(0, 5).join(', ')}${missingBooks.length > 5 ? '…' : ''}`);
  }

  // Pick one sample verse (real text from the supplied file only — never invented)
  let sample = null;
  const preferredSample = bookMap.get('JHN')?.chapters?.[2]?.[15];
  if (preferredSample) {
    sample = { reference: 'John 3:16', text: preferredSample };
  } else if (books[0]?.chapters?.[0]?.[0]) {
    sample = { reference: `${books[0].englishName} 1:1`, text: books[0].chapters[0][0] };
  }

  const normalized = {
    id: String(id).replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase(),
    language: String(language).toLowerCase(),
    name: String(name).trim() || 'Imported Bible',
    source,
    importedAt: new Date().toISOString(),
    books: books.map(({ id: bId, order, name: bName, chapters }) => ({
      id: bId,
      order,
      name: bName,
      chapters
    }))
  };

  return {
    bible: normalized,
    report: {
      detectedSchema: schema,
      id: normalized.id,
      language: normalized.language,
      name: normalized.name,
      bookCount: books.length,
      chapterCount,
      verseCount,
      missingBooks,
      unmatchedBooks,
      warnings,
      sample
    }
  };
}

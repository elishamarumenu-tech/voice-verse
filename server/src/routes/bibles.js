import express from 'express';
import { bibleStore } from '../bibleStore.js';
import { parseVoiceInput } from '../../../shared/parser.js';

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    translations: bibleStore.listTranslations(),
    hasEnglish: bibleStore.hasLanguage('en'),
    hasTelugu: bibleStore.hasLanguage('te')
  });
});

router.get('/bibles', (_req, res) => {
  res.json({
    translations: bibleStore.listTranslations(),
    hasEnglish: bibleStore.hasLanguage('en'),
    hasTelugu: bibleStore.hasLanguage('te')
  });
});

router.get('/books', (_req, res) => {
  res.json({ books: bibleStore.getBooksCatalog() });
});

router.get('/verse', (req, res) => {
  const { book, chapter, start, end, verse } = req.query;
  if (!book || !chapter) {
    return res.status(400).json({ error: 'Query params "book" and "chapter" are required.' });
  }
  const vStart = parseInt(start ?? verse ?? '1', 10);
  const vEnd = parseInt(end ?? String(vStart), 10);
  const payload = bibleStore.getVersePayload(String(book).toUpperCase(), parseInt(String(chapter), 10), vStart, vEnd);
  if (!payload) {
    return res.status(404).json({ error: 'Verse not found.' });
  }
  res.json(payload);
});

router.get('/chapter', (req, res) => {
  const { book, chapter } = req.query;
  if (!book || !chapter) {
    return res.status(400).json({ error: 'Query params "book" and "chapter" are required.' });
  }
  const payload = bibleStore.getChapterVerses(String(book).toUpperCase(), parseInt(String(chapter), 10));
  if (!payload) {
    return res.status(404).json({ error: 'Chapter not found.' });
  }
  res.json(payload);
});

router.post('/step', (req, res) => {
  const { reference, delta = 1 } = req.body || {};
  const payload = bibleStore.stepVerse(reference || null, delta >= 0 ? 1 : -1);
  if (!payload) {
    return res.status(404).json({ error: 'No Bible data loaded.' });
  }
  res.json(payload);
});

router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  const lang = String(req.query.lang || 'all');
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '30'), 10)));

  if (!q) {
    return res.json({ mode: 'empty', query: q, results: [], parsed: null });
  }

  // First try interpreting as a Bible reference (e.g. "John 3:16" or "యోహాను 3 16")
  const parsed = parseVoiceInput(q, {
    speechConfidence: 1,
    getVerseCount: (bookId, ch) => bibleStore.getVerseCount(bookId, ch)
  });

  if (parsed.type === 'reference') {
    const versePayload = bibleStore.getVersePayload(
      parsed.reference.bookId,
      parsed.reference.chapter,
      parsed.reference.verseStart,
      parsed.reference.verseEnd
    );
    if (versePayload) {
      return res.json({
        mode: 'reference',
        query: q,
        parsed,
        results: [versePayload]
      });
    }
  }

  // Otherwise run keyword full-text search + attach any reference suggestions
  // Only attach fuzzy book suggestions when there are no keyword matches OR a chapter/verse was specified.
  const textResults = bibleStore.searchText(q, { lang, limit });
  const shouldIncludeParsed =
    parsed.type === 'reference' ||
    Boolean(parsed.reference?.chapter) ||
    (textResults.length === 0 && Boolean(parsed.suggestions?.length));

  return res.json({
    mode: textResults.length > 0 ? 'text' : (parsed.suggestions?.length ? 'suggestions' : 'empty'),
    query: q,
    parsed: shouldIncludeParsed ? parsed : null,
    results: textResults
  });
});

/**
 * Resolves a voice transcript (or manual command) against loaded Bible translations.
 * Always validates chapter/verse existence; returns suggestions on low confidence or invalid ref.
 */
router.post('/resolve', (req, res) => {
  const { transcript, confidence = 1 } = req.body || {};
  const parsed = parseVoiceInput(transcript, {
    speechConfidence: typeof confidence === 'number' ? confidence : 1,
    getVerseCount: (bookId, ch) => bibleStore.getVerseCount(bookId, ch)
  });

  if (parsed.type === 'reference') {
    const versePayload = bibleStore.getVersePayload(
      parsed.reference.bookId,
      parsed.reference.chapter,
      parsed.reference.verseStart,
      parsed.reference.verseEnd
    );
    if (!versePayload) {
      return res.json({
        type: 'not_found',
        raw: transcript,
        reason: 'That verse is not available in the loaded Bible data.',
        suggestions: parsed.suggestions || []
      });
    }
    return res.json({ ...parsed, verse: versePayload });
  }

  return res.json(parsed);
});

export default router;

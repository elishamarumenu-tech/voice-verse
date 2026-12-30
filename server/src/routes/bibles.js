import express from 'express';
import { bibleStore } from '../bibleStore.js';
import { requireAdmin } from '../auth.js';
import { parseVoiceInput } from '../../../shared/parser.js';

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    database: 'sqlite (immutable Bible protection enabled)',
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

// Admin-only backup endpoints
router.get('/bibles/backups', requireAdmin, (_req, res) => {
  res.json({ ok: true, backups: bibleStore.listBackups() });
});

router.post('/bibles/backup', requireAdmin, (req, res) => {
  const id = String(req.body?.translationId || 'te');
  const backup = bibleStore.createManualBackup(id, req.user.id);
  if (!backup) {
    return res.status(404).json({ error: `Translation "${id}" not found.` });
  }
  res.json({ ok: true, backup, backups: bibleStore.listBackups() });
});

// Explicitly block deletion and modification of permanently protected Bible translations
router.delete('/bibles/:id', (_req, res) => {
  return res.status(403).json({
    error: 'Bible translations are permanently protected and cannot be deleted by any user.'
  });
});

router.put('/bibles/:id', requireAdmin, (_req, res) => {
  return res.status(403).json({
    error: 'Use the Admin Bible Import endpoint (/api/import/commit) so an automatic backup is created first.'
  });
});

router.patch('/bibles/:id', requireAdmin, (_req, res) => {
  return res.status(403).json({
    error: 'Bible content is immutable. Use /api/import/commit as Admin to safely replace with backup.'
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
      return res.json({ mode: 'reference', query: q, parsed, results: [versePayload] });
    }
  }

  const textResults = bibleStore.searchText(q, { lang, limit });
  const shouldIncludeParsed =
    parsed.type === 'reference' ||
    Boolean(parsed.reference?.chapter) ||
    (textResults.length === 0 && Boolean(parsed.suggestions?.length));

  // If simple substring search returns nothing, fall back to intelligent verse matching
  if (textResults.length === 0 && q.length >= 4) {
    const smart = bibleStore.matchSpokenVerse(q, { language: lang === 'all' ? 'auto' : lang, limit });
    const smartResults = [smart.best, ...(smart.alternatives || [])].filter(Boolean);
    if (smartResults.length > 0) {
      return res.json({
        mode: 'smart',
        query: q,
        parsed: shouldIncludeParsed ? parsed : null,
        results: smartResults
      });
    }
  }

  return res.json({
    mode: textResults.length > 0 ? 'text' : (parsed.suggestions?.length ? 'suggestions' : 'empty'),
    query: q,
    parsed: shouldIncludeParsed ? parsed : null,
    results: textResults
  });
});

/**
 * Automatic spoken Telugu/English Bible verse detector.
 * Speak a verse directly (e.g. "యెహోవా నా కాపరి నాకు లేమి కలుగదు") -> returns
 * best matching verse + alternatives with confidence scores.
 */
router.post('/match-verse', (req, res) => {
  const { text, language = 'auto', limit = 6 } = req.body || {};
  const result = bibleStore.matchSpokenVerse(String(text || ''), {
    language: String(language || 'auto'),
    limit: Math.min(20, Math.max(1, Number(limit) || 6))
  });
  res.json({ ok: true, ...result });
});

/**
 * Smart voice resolver:
 *  1. Checks commands ("next verse", "తర్వాత వచనం", "clear")
 *  2. Checks explicit references ("John 3 16", "యోహాను 3 16")
 *  3. Automatically matches spoken Telugu/English Bible verse text!
 */
router.post('/resolve', (req, res) => {
  const { transcript, confidence = 1, language = 'auto' } = req.body || {};
  const parsed = parseVoiceInput(transcript, {
    speechConfidence: typeof confidence === 'number' ? confidence : 1,
    getVerseCount: (bookId, ch) => bibleStore.getVerseCount(bookId, ch)
  });

  if (parsed.type === 'command') {
    return res.json(parsed);
  }

  if (parsed.type === 'reference') {
    const versePayload = bibleStore.getVersePayload(
      parsed.reference.bookId,
      parsed.reference.chapter,
      parsed.reference.verseStart,
      parsed.reference.verseEnd
    );
    if (versePayload) {
      return res.json({ ...parsed, verse: versePayload });
    }
  }

  // Automatic spoken verse content matching
  const matched = bibleStore.matchSpokenVerse(transcript, { language });
  if (matched.best) {
    return res.json({
      type: 'verse_match',
      raw: transcript,
      matchType: matched.matchType,
      confidence: matched.confidence,
      verse: matched.best,
      label: matched.best.label,
      teLabel: matched.best.teLabel,
      alternatives: matched.alternatives
    });
  }

  return res.json({
    ...parsed,
    type: parsed.type === 'ambiguous' ? 'ambiguous' : 'not_found',
    alternatives: matched.alternatives || [],
    reason: parsed.reason || 'No matching Bible verse was found for what was spoken.'
  });
});

export default router;

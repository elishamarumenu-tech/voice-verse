/**
 * Automatic Telugu & English Spoken Bible Verse Matcher.
 *
 * When a user speaks a verse directly — e.g.
 *   "యెహోవా నా కాపరి నాకు లేమి కలుగదు"
 * — this engine automatically identifies the matching Bible verse(s) WITHOUT
 * requiring a book/chapter/verse reference or a separate search click.
 *
 * Multi-signal scoring handles:
 *  1. Exact full-verse matches
 *  2. Partial verse matches (speaking just the start or middle of a verse)
 *  3. Telugu pronunciation / STT variations (phonetic folding + vowel length smoothing)
 *  4. Joined/split Telugu word errors (character 3-gram overlap)
 *  5. IDF-weighted tokens so distinctive words ("కాపరి", "ప్రేమించాడు") rank accurately
 *  6. Traditional vs modern Telugu phrasing synonyms (e.g. "లేమి" / "లోటూ")
 */

const STOP_WORDS_EN = new Set([
  'the', 'and', 'of', 'to', 'in', 'a', 'that', 'is', 'for', 'it', 'with', 'as', 'his',
  'on', 'be', 'at', 'by', 'this', 'have', 'from', 'or', 'he', 'not', 'but', 'are', 'unto',
  'shall', 'was', 'were', 'which', 'all', 'we', 'they', 'their', 'our', 'your'
]);

const STOP_WORDS_TE = new Set([
  'ఆ', 'ఈ', 'ఆయన', 'ఆయనకు', 'మరియు', 'అని', 'కూడా', 'కాని', 'ఒక', 'ఉన్న', 'లో', 'నుండి', 'కోసం'
]);

// Light synonym / phrasing bridges between traditional BSI Telugu & IRV Telugu
// so spoken familiar quotes match cleanly across versions without inventing verse text.
const TELUGU_PHRASE_SYNONYMS = {
  'లేమి': 'లోటు',
  'కలుగదు': 'లేదు',
  'బలపరచు': 'బలం',
  'దూరం': 'దూరంగా',
  'ప్రేమించి': 'ప్రేమించాడు',
  'నిత్యజీవము': 'నిత్యజీవం',
  'విశ్వసించు': 'విశ్వాసం',
  'సమస్తము': 'అన్నీ',
  'సమస్తం': 'అన్నీ',
  'నశించక': 'నశించకుండా',
  'రక్షింపబడు': 'రక్షణ'
};

/**
 * Cleans punctuation, zero-width chars, and stray quotes while keeping Telugu & Latin script.
 */
export function normalizeVerseText(str) {
  return String(str || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase()
    // Keep \p{M} (combining marks) so Telugu vowel signs & halants are preserved!
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Phonetic folding for Telugu STT tolerance:
 * - Merges aspirated & unaspirated consonants (ఖ->క, ఘ->గ, ధ->ద, భ->బ, etc.)
 * - Merges sibilants (శ/ష->స), retroflex liquids/nasals (ణ->న, ళ->ల)
 * - Smooths short/long vowel signs (ీ->ి, ూ->ు, ే->ె, ో->ొ, ా->ా)
 * - Drops trailing 'ము'/'ం' noun endings where spoken Telugu varies ("నిత్యజీవము" vs "నిత్యజీవం")
 */
export function phoneticFoldTelugu(token) {
  let s = String(token || '');
  if (TELUGU_PHRASE_SYNONYMS[s]) s = TELUGU_PHRASE_SYNONYMS[s];

  return s
    // Aspirated -> unaspirated
    .replace(/ఖ/g, 'క')
    .replace(/ఘ/g, 'గ')
    .replace(/ఛ/g, 'చ')
    .replace(/ఝ/g, 'జ')
    .replace(/ఠ/g, 'ట')
    .replace(/ఢ/g, 'డ')
    .replace(/థ/g, 'త')
    .replace(/ధ/g, 'ద')
    .replace(/ఫ/g, 'ప')
    .replace(/భ/g, 'బ')
    // Sibilants & nasals/liquids
    .replace(/[శష]/g, 'స')
    .replace(/ణ/g, 'న')
    .replace(/ళ/g, 'ల')
    .replace(/ఱ/g, 'ర')
    // Long vowel signs -> short
    .replace(/ీ/g, 'ి')
    .replace(/ూ/g, 'ు')
    .replace(/ే/g, 'ె')
    .replace(/ో/g, 'ొ')
    .replace(/ై/g, 'య')
    .replace(/ౌ/g, 'వ')
    // Anusvara / visarga smoothing
    .replace(/ః/g, '')
    // Normalize common trailing 'ము' / 'ం' / 'ు' variations
    .replace(/ము$/g, 'ం')
    .replace(/ం$/g, 'న');
}

export function isTeluguText(text) {
  return /[\u0c00-\u0c7f]/.test(String(text || ''));
}

function tokenize(normText, isTe) {
  const raw = normText.split(' ').filter((w) => w.length >= 2);
  const stop = isTe ? STOP_WORDS_TE : STOP_WORDS_EN;
  const filtered = raw.filter((w) => !stop.has(w));
  return filtered.length > 0 ? filtered : raw;
}

function buildCharTrigrams(str) {
  const compact = str.replace(/\s+/g, '');
  const grams = new Set();
  if (compact.length < 3) {
    if (compact) grams.add(compact);
    return grams;
  }
  for (let i = 0; i <= compact.length - 3; i += 1) {
    grams.add(compact.slice(i, i + 3));
  }
  return grams;
}

/**
 * Strips Telugu vowel signs to build a fuzzy consonant skeleton so STT vowel-drops
 * like "యహొవ" vs "యెహోవా" or "కాపర" vs "కాపరి" still match reliably.
 */
function consonantSkeleton(str) {
  return String(str || '').replace(/[\u0c3e-\u0c4c\u0c55\u0c56\u0c62\u0c63]/g, '');
}

function trigramOverlap(queryGrams, docText) {
  if (queryGrams.size === 0) return 0;
  let hits = 0;
  for (const g of queryGrams) {
    if (docText.includes(g)) hits += 1;
  }
  return hits / queryGrams.size;
}

export class VerseMatcher {
  constructor() {
    this.entries = []; // { key, bookId, chapter, verse, lang, norm, folded, tokens, tokenSet, foldedSet, text }
    this.tokenPostings = new Map();  // token -> number[] (indices into entries)
    this.foldedPostings = new Map(); // foldedToken -> number[]
    this.tokenIdf = new Map();       // foldedToken -> number
    this.ready = false;
  }

  /**
   * Builds inverted indices from all stored verses (Telugu + English).
   * Pass rows as: [{ translation_id, language, book_id, chapter, verse, text }]
   */
  buildIndex(rows = []) {
    this.entries = [];
    this.tokenPostings = new Map();
    this.foldedPostings = new Map();
    this.tokenIdf = new Map();

    const docFreq = new Map();

    for (const row of rows) {
      const text = String(row.text || '').trim();
      if (!text) continue;
      const lang = row.language || (isTeluguText(text) ? 'te' : 'en');
      const isTe = lang === 'te';
      const norm = normalizeVerseText(text);
      const rawTokens = tokenize(norm, isTe);
      const foldedTokens = isTe ? rawTokens.map(phoneticFoldTelugu) : rawTokens;
      const foldedNorm = isTe ? rawTokens.map(phoneticFoldTelugu).join(' ') : norm;

      const idx = this.entries.length;
      const uniqueRaw = new Set(rawTokens);
      const uniqueFolded = new Set(foldedTokens);

      this.entries.push({
        bookId: row.book_id,
        chapter: row.chapter,
        verse: row.verse,
        lang,
        text,
        norm,
        foldedNorm,
        skeleton: isTe ? consonantSkeleton(foldedNorm) : foldedNorm,
        tokenCount: rawTokens.length,
        tokenSet: uniqueRaw,
        foldedSet: uniqueFolded
      });

      for (const tok of uniqueRaw) {
        let arr = this.tokenPostings.get(tok);
        if (!arr) { arr = []; this.tokenPostings.set(tok, arr); }
        arr.push(idx);
      }
      for (const fTok of uniqueFolded) {
        let arr = this.foldedPostings.get(fTok);
        if (!arr) { arr = []; this.foldedPostings.set(fTok, arr); }
        arr.push(idx);
        docFreq.set(fTok, (docFreq.get(fTok) || 0) + 1);
      }
    }

    const totalDocs = Math.max(1, this.entries.length);
    for (const [tok, df] of docFreq.entries()) {
      this.tokenIdf.set(tok, Math.log((totalDocs + 1) / (df + 1)) + 1);
    }

    this.ready = true;
  }

  /**
   * Automatically matches spoken Telugu or English text against stored Bible verses.
   * Returns { query, lang, matchType, confidence, best, alternatives }.
   */
  match(spokenText, { language = 'auto', limit = 6 } = {}) {
    const raw = String(spokenText || '').trim();
    const normQuery = normalizeVerseText(raw);
    if (!normQuery || normQuery.length < 3 || !this.ready) {
      return { query: raw, lang: language, matchType: 'none', confidence: 0, best: null, alternatives: [] };
    }

    const detectedIsTe = language === 'te' ? true : (language === 'en' ? false : isTeluguText(normQuery));
    const targetLang = detectedIsTe ? 'te' : 'en';
    const qTokens = tokenize(normQuery, detectedIsTe);
    const qFolded = detectedIsTe ? qTokens.map(phoneticFoldTelugu) : qTokens;
    const qFoldedUnique = Array.from(new Set(qFolded));
    const qFoldedNorm = qFolded.join(' ');
    const qGrams = buildCharTrigrams(qFoldedNorm.replace(/\s+/g, ''));
    const qSkelGrams = detectedIsTe ? buildCharTrigrams(consonantSkeleton(qFoldedNorm).replace(/\s+/g, '')) : null;

    // Candidate retrieval via IDF-weighted postings (cap ultra-common stop tokens)
    const candidateScores = new Map(); // entryIdx -> weightedTokenScore
    let maxPossibleIdf = 0;

    for (const fTok of qFoldedUnique) {
      const idf = this.tokenIdf.get(fTok) || 2.5;
      maxPossibleIdf += idf;

      const posting = this.foldedPostings.get(fTok);
      if (!posting || posting.length > 4000) continue;

      for (const idx of posting) {
        const entry = this.entries[idx];
        if (entry.lang !== targetLang) continue;
        candidateScores.set(idx, (candidateScores.get(idx) || 0) + idf);
      }
    }

    // Fallback: if no postings matched (e.g. heavily mangled STT), scan exact prefix/trigrams on small subset?
    // Try raw substring tokens of length >= 3 across target language entries.
    if (candidateScores.size === 0) {
      const parts = normQuery.split(' ').filter((w) => w.length >= 3);
      for (let idx = 0; idx < this.entries.length; idx += 1) {
        const entry = this.entries[idx];
        if (entry.lang !== targetLang) continue;
        if (parts.some((p) => entry.norm.includes(p))) {
          candidateScores.set(idx, 1);
          if (candidateScores.size >= 300) break;
        }
      }
    }

    if (candidateScores.size === 0) {
      return { query: raw, lang: targetLang, matchType: 'none', confidence: 0, best: null, alternatives: [] };
    }

    // Keep top 120 candidates by raw IDF token sum for detailed scoring
    const topCandidates = Array.from(candidateScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 120);

    const safeMaxIdf = Math.max(1, maxPossibleIdf);
    const scored = [];

    for (const [idx, idfHit] of topCandidates) {
      const entry = this.entries[idx];

      // 1. Exact full or substring match
      const exactFull = entry.norm === normQuery;
      const exactSubstring = !exactFull && normQuery.length >= 8 && entry.norm.includes(normQuery);
      const reverseSubstring = !exactFull && !exactSubstring && entry.norm.length >= 8 && normQuery.includes(entry.norm);

      // 2. Token IDF recall (how much of what the user spoke appears in this verse)
      const idfRecall = Math.min(1, idfHit / safeMaxIdf);

      // 3. Exact (non-folded) token precision boost
      let exactTokenHits = 0;
      for (const t of qTokens) {
        if (entry.tokenSet.has(t)) exactTokenHits += 1;
      }
      const exactTokenRatio = qTokens.length ? exactTokenHits / qTokens.length : 0;

      // 4. Character trigram similarity against phonetic-folded text + vowel-drop skeleton
      const gramSimFolded = trigramOverlap(qGrams, entry.foldedNorm.replace(/\s+/g, ''));
      const gramSimSkel = (detectedIsTe && qSkelGrams)
        ? trigramOverlap(qSkelGrams, entry.skeleton.replace(/\s+/g, ''))
        : 0;
      const gramSim = Math.max(gramSimFolded, gramSimSkel * 0.92);

      // 5. Length proximity (prefer concise exact verses over huge multi-sentence verses containing same words)
      const lenRatio = Math.min(entry.tokenCount, qTokens.length) / Math.max(1, Math.max(entry.tokenCount, qTokens.length));

      // Combine scores
      let score =
        idfRecall * 0.48 +
        gramSim * 0.30 +
        exactTokenRatio * 0.14 +
        lenRatio * 0.08;

      if (exactFull) score = 1.0;
      else if (exactSubstring) score = Math.max(score, 0.90 + lenRatio * 0.08);
      else if (reverseSubstring) score = Math.max(score, 0.86 + lenRatio * 0.08);

      // Contiguous 2-word phrase boost (e.g. "యెహోవా నా కాపరి")
      if (qFolded.length >= 2) {
        let bigramsHit = 0;
        for (let i = 0; i < qFolded.length - 1; i += 1) {
          const phrase = `${qFolded[i]} ${qFolded[i + 1]}`;
          if (entry.foldedNorm.includes(phrase)) bigramsHit += 1;
        }
        const bigramRatio = bigramsHit / (qFolded.length - 1);
        score = Math.min(0.99, score + bigramRatio * 0.12);
      }

      if (score >= 0.36) {
        scored.push({
          bookId: entry.bookId,
          chapter: entry.chapter,
          verse: entry.verse,
          lang: entry.lang,
          score: Number(Math.min(1, score).toFixed(3)),
          exact: exactFull || exactSubstring,
          matchedTokens: qTokens.filter((t, i) => entry.tokenSet.has(t) || entry.foldedSet.has(qFolded[i]))
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    const results = scored.slice(0, limit);

    if (results.length === 0) {
      return { query: raw, lang: targetLang, matchType: 'none', confidence: 0, best: null, alternatives: [] };
    }

    const best = results[0];
    let matchType = 'fuzzy';
    if (best.exact && best.score >= 0.9) matchType = 'exact';
    else if (best.score >= 0.72) matchType = 'partial';
    else if (best.score < 0.50) matchType = 'none';

    if (matchType === 'none') {
      return {
        query: raw,
        lang: targetLang,
        matchType: 'none',
        confidence: best.score,
        best: null,
        alternatives: results.slice(0, 4)
      };
    }

    return {
      query: raw,
      lang: targetLang,
      matchType,
      confidence: best.score,
      best,
      alternatives: results.slice(1, 5)
    };
  }
}

export const verseMatcher = new VerseMatcher();

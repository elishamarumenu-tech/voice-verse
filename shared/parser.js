/**
 * Voice command & Bible reference parser for English (en-IN) and Telugu (te-IN).
 * Handles:
 *  - Navigation commands: next verse, previous verse, clear (EN + TE)
 *  - Reference patterns: "John 3 16", "John chapter 3 verse 16", "John 3:16",
 *    "First Corinthians 13 4 to 7", "1 Cor 13:4-7", Telugu equivalents
 *  - Spoken number words (EN & TE)
 *  - Fuzzy book matching for common speech-recognition misrecognitions
 *  - Confidence scoring & ranked suggestions when ambiguous or nonexistent
 */
import { BIBLE_BOOKS, BOOKS_BY_ID } from './books.js';
import { convertNumberWords, normalizeDigits, parseBookPrefixNumber } from './numbers.js';

export const HIGH_CONFIDENCE_THRESHOLD = 0.72;
export const SUGGESTION_THRESHOLD = 0.56;

const COMMAND_PATTERNS = {
  next: [
    /^(?:go\s+(?:to\s+)?(?:the\s+)?)?next(?:\s+(?:verse|one|slide|scripture))?$/i,
    /^(?:advance|forward|move\s+forward|continue)$/i,
    /^(?:తర్వాత|తరువాతి|తర్వాతి|ముందుకు)(?:\s+(?:వచనం|వచనము|దానికి|వచనానికి))?$/i,
    /^(?:next\s+vachanam|tharvatha\s+vachanam|tarvata\s+vachanam)$/i
  ],
  previous: [
    /^(?:go\s+(?:to\s+)?(?:the\s+)?)?(?:previous|prev|last|back|prior)(?:\s+(?:verse|one|slide|scripture))?$/i,
    /^(?:go\s+back|move\s+back)$/i,
    /^(?:ముందు|మునుపటి|వెనక్కి|వెనుక)(?:\s+(?:వచనం|వచనము|దానికి|వచనానికి))?$/i,
    /^(?:mundu\s+vachanam|venakki|munupati\s+vachanam)$/i
  ],
  clear: [
    /^(?:clear|blank|hide|black|blackout|reset|close|remove|turn\s+off)(?:\s+(?:screen|display|verse|all|slide|it|text))?$/i,
    /^(?:క్లియర్|తొలగించు|ఖాళీ|ఖాళీ\s+చేయి|తీసివేయి|తెర\s+ఖాళీ|ఆపు)(?:\s+(?:చేయి|చేయండి|స్క్రీన్))?$/i,
    /^(?:screen\s+clear|display\s+clear|tholaginchu)$/i
  ]
};

const STOP_WORDS_BEFORE_BOOK = new Set([
  'go', 'to', 'turn', 'open', 'read', 'show', 'display', 'please', 'book', 'of', 'the',
  'find', 'put', 'up', 'pull', 'bring', 'let', 'us', 'let\'s', 'from', 'in',
  'చూపించు', 'చదువు', 'తెరువు', 'దయచేసి', 'గ్రంథం', 'గ్రంథము', 'పుస్తకం'
]);

const CHAPTER_WORDS = new Set([
  'chapter', 'chapters', 'chap', 'ch', 'chp',
  'అధ్యాయం', 'అధ్యాయము', 'అధ్యాయంలో', 'అధ్యాయమునకు', 'adhyayam', 'adhyayamu'
]);

const VERSE_WORDS = new Set([
  'verse', 'verses', 'ver', 'vs', 'v', 'vv',
  'వచనం', 'వచనము', 'వచనాలు', 'వచనములు', 'వచనంలో', 'vachanam', 'vachanamu'
]);

const RANGE_WORDS = new Set([
  'to', 'through', 'thru', 'until', 'till', 'dash', 'hyphen', 'and', '-', '–', '—',
  'నుండి', 'నుంచి', 'వరకు', 'వరకూ', 'nundi', 'nunchi', 'varaku'
]);

// Build a normalized lookup index for book names & aliases
function normalizeText(str) {
  return normalizeDigits(String(str || ''))
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[.,;:!?()[\]{}"]/g, ' ')
    .replace(/[-–—]/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeBookKey(str) {
  return normalizeDigits(String(str || ''))
    .toLowerCase()
    .replace(/[^a-z0-9\u0c00-\u0c7f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTeluguBookSuffixes(key) {
  return key
    .replace(/\s+(?:రాసిన\s+పత్రిక|రాసిన\s+సువార్త|పత్రిక|సువార్త|గ్రంథము|గ్రంథం|పుస్తకం)$/g, '')
    .trim();
}

const BOOK_INDEX_ENTRIES = [];
for (const book of BIBLE_BOOKS) {
  const rawNames = [
    book.name,
    book.id.toLowerCase(),
    ...(book.enAliases || []),
    book.teName,
    ...(book.teAliases || [])
  ].filter(Boolean);

  const seen = new Set();
  for (const name of rawNames) {
    const key = normalizeBookKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    BOOK_INDEX_ENTRIES.push({
      book,
      key,
      compact: key.replace(/\s+/g, ''),
      isCanonical: key === normalizeBookKey(book.name) || key === normalizeBookKey(book.teName),
      isId: key === normalizeBookKey(book.id),
      isTelugu: /[\u0c00-\u0c7f]/.test(key)
    });
  }
}

/**
 * Standard Levenshtein edit distance.
 */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Computes similarity score [0..1] between a candidate book query and an index entry.
 */
function scoreBookCandidate(queryRaw, entry) {
  const query = normalizeBookKey(queryRaw);
  const qCompact = query.replace(/\s+/g, '');
  if (!query || !qCompact) return 0;

  if (query === entry.key || qCompact === entry.compact) {
    if (entry.isCanonical) return 1.0;
    if (entry.isId) return 0.94;
    return 0.98;
  }

  // Exact prefix match for abbreviations (length >= 3)
  if (qCompact.length >= 3 && entry.compact.startsWith(qCompact)) {
    const ratio = qCompact.length / entry.compact.length;
    return Math.min(0.9, 0.72 + ratio * 0.22);
  }

  // Guard against matching numbered book prefix incorrectly
  const qNum = qCompact.match(/^([123])/)?.[1] || null;
  const eNum = entry.compact.match(/^([123])/)?.[1] || null;
  if (qNum !== eNum) {
    // Allow slight fallback only when user didn't specify a number and entry has one? No, heavily penalize mismatch.
    if (qNum && eNum && qNum !== eNum) return 0;
  }

  const maxLen = Math.max(qCompact.length, entry.compact.length);
  const dist = levenshtein(qCompact, entry.compact);
  let sim = 1 - dist / maxLen;

  // Small boost if first 2 characters match
  if (qCompact.slice(0, 2) === entry.compact.slice(0, 2) && maxLen >= 4) {
    sim += 0.05;
  }

  // Penalize comparing numbered vs unnumbered (e.g. "john" vs "1john")
  if (qNum !== eNum) {
    sim -= 0.22;
  }

  // Penalize very short fuzzy queries matching long unrelated names,
  // and prevent short abbreviations (<= 3 chars) from falsely matching longer words like "shepherd".
  if (qCompact.length <= 2 && dist > 0) {
    sim -= 0.35;
  }
  if (entry.compact.length <= 3 && qCompact.length >= 5) {
    sim -= 0.35;
  }

  return Math.max(0, Math.min(0.97, sim));
}

/**
 * Matches a book phrase and returns ranked unique books with similarity scores.
 */
export function matchBook(query, { limit = 5 } = {}) {
  const normalized = normalizeBookKey(query);
  if (!normalized) return [];

  // Normalize leading ordinal/roman prefix (e.g. "first corinthians" -> "1 corinthians")
  // and strip descriptive Telugu suffixes (e.g. "హెబ్రీయులకు రాసిన పత్రిక" -> "హెబ్రీయులకు")
  const variants = [normalized];
  const stripped = stripTeluguBookSuffixes(normalized);
  if (stripped && stripped !== normalized) variants.push(stripped);

  for (const base of [...variants]) {
    const parts = base.split(' ');
    const firstNum = parts.length >= 2 ? parseBookPrefixNumber(parts[0]) : null;
    if (firstNum !== null) {
      variants.push(`${firstNum} ${parts.slice(1).join(' ')}`);
    }
  }

  const bestByBookId = new Map();
  for (const variant of variants) {
    for (const entry of BOOK_INDEX_ENTRIES) {
      const score = scoreBookCandidate(variant, entry);
      if (score <= 0) continue;
      const existing = bestByBookId.get(entry.book.id);
      if (!existing || score > existing.score) {
        bestByBookId.set(entry.book.id, {
          book: entry.book,
          score,
          exact: score >= 0.98
        });
      }
    }
  }

  return Array.from(bestByBookId.values())
    .sort((a, b) => b.score - a.score || a.book.order - b.book.order)
    .slice(0, limit);
}

/**
 * Detects navigation commands (next verse, previous verse, clear) in EN or TE.
 */
export function parseCommand(rawText) {
  const cleaned = normalizeText(rawText).replace(/\s+-\s+/g, ' ').trim();
  if (!cleaned) return null;

  for (const [command, regexes] of Object.entries(COMMAND_PATTERNS)) {
    for (const rx of regexes) {
      if (rx.test(cleaned)) {
        return {
          type: 'command',
          command,
          confidence: 0.98,
          raw: rawText
        };
      }
    }
  }
  return null;
}

/**
 * Splits a normalized utterance into book phrase tokens and numeric reference info.
 */
function extractBookAndNumbers(rawText) {
  // Handle colon syntax like "John 3:16-18" and Telugu digits
  let prepared = normalizeDigits(String(rawText || ''))
    .trim()
    .replace(/(\d)\s*:\s*(\d)/g, '$1 : $2')
    .replace(/(\d)\s*[-–—]\s*(\d)/g, '$1 - $2')
    .replace(/[.,;!?()[\]{}"'’`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  // Handle compact forms like "1cor13:4" or "jn3:16"
  prepared = prepared.replace(/([a-z\u0c00-\u0c7f])(\d)/gi, '$1 $2');

  let tokens = prepared.split(' ').filter(Boolean);

  // Strip leading conversational filler words ("go to", "turn to", "show", etc.)
  while (tokens.length > 1 && STOP_WORDS_BEFORE_BOOK.has(tokens[0])) {
    tokens.shift();
  }

  // Convert a leading book prefix number (e.g. "first" / "1st" / "I" / "మొదటి") ONLY when followed by a word
  let bookPrefixNumber = null;
  if (tokens.length >= 2) {
    const maybePrefix = parseBookPrefixNumber(tokens[0]);
    if (maybePrefix !== null && !/^\d+$/.test(tokens[1]) && !CHAPTER_WORDS.has(tokens[1])) {
      bookPrefixNumber = String(maybePrefix);
      tokens = tokens.slice(1);
    }
  }

  // Convert remaining spoken number words into numeric strings
  const converted = convertNumberWords(tokens);

  // Find where the reference numbers begin (first pure integer or chapter keyword)
  let splitIdx = converted.length;
  for (let i = 0; i < converted.length; i += 1) {
    const tok = converted[i];
    if (/^\d+$/.test(tok) || CHAPTER_WORDS.has(tok) || VERSE_WORDS.has(tok)) {
      splitIdx = i;
      break;
    }
  }

  // Handle edge case like "1 Corinthians 13 4" if prefix wasn't caught
  if (splitIdx === 0 && converted.length >= 2 && /^[123]$/.test(converted[0]) && !/^\d+$/.test(converted[1])) {
    bookPrefixNumber = converted[0];
    const rest = converted.slice(1);
    let innerSplit = rest.length;
    for (let i = 0; i < rest.length; i += 1) {
      if (/^\d+$/.test(rest[i]) || CHAPTER_WORDS.has(rest[i]) || VERSE_WORDS.has(rest[i])) {
        innerSplit = i;
        break;
      }
    }
    return {
      bookTokens: [bookPrefixNumber, ...rest.slice(0, innerSplit)],
      refTokens: rest.slice(innerSplit)
    };
  }

  const bookTokens = converted.slice(0, splitIdx);
  if (bookPrefixNumber) bookTokens.unshift(bookPrefixNumber);

  // Clean trailing filler words like Telugu "పుస్తకం"/"గ్రంథం" inside book phrase if duplicated? Keep canonical matching!
  const refTokens = converted.slice(splitIdx);
  return { bookTokens, refTokens };
}

/**
 * Parses numeric tokens after the book name into { chapter, verseStart, verseEnd }.
 */
function parseReferenceNumbers(refTokens, book) {
  let chapter = null;
  let verseStart = null;
  let verseEnd = null;
  let sawRange = false;
  let sawVerseKeyword = false;

  // Single-chapter books (Obadiah, Philemon, 2 John, 3 John, Jude)
  const isSingleChapter = book && book.chapters === 1;

  for (let i = 0; i < refTokens.length; i += 1) {
    const t = refTokens[i];
    if (CHAPTER_WORDS.has(t)) continue;
    if (t === ':' ) continue;
    if (VERSE_WORDS.has(t)) {
      sawVerseKeyword = true;
      continue;
    }
    if (RANGE_WORDS.has(t)) {
      if (verseStart !== null) sawRange = true;
      continue;
    }
    if (/^\d+$/.test(t)) {
      const num = parseInt(t, 10);
      if (chapter === null) {
        if (sawVerseKeyword && isSingleChapter) {
          chapter = 1;
          verseStart = num;
        } else {
          chapter = num;
        }
      } else if (verseStart === null) {
        verseStart = num;
      } else if (verseEnd === null) {
        verseEnd = num;
        sawRange = true;
      }
    }
  }

  // Convenience for single-chapter books: "Jude 14" -> Jude 1:14
  if (isSingleChapter && chapter !== null && verseStart === null && chapter > 1) {
    verseStart = chapter;
    chapter = 1;
  }

  // If verseStart given without verseEnd, default to single verse
  if (chapter !== null && verseStart !== null && verseEnd === null) {
    verseEnd = verseStart;
  }

  // Normalize reversed range ("16 to 14" -> swap)
  if (verseStart !== null && verseEnd !== null && verseEnd < verseStart) {
    const tmp = verseStart;
    verseStart = verseEnd;
    verseEnd = tmp;
  }

  return { chapter, verseStart, verseEnd, isRange: sawRange && verseEnd !== verseStart };
}

/**
 * Formats a parsed reference cleanly for display.
 */
export function formatReference(ref, { language = 'en' } = {}) {
  if (!ref) return '';
  const book = BOOKS_BY_ID.get(ref.bookId);
  const bookName = language === 'te' ? (book?.teName || ref.bookName) : (book?.name || ref.bookName);
  if (!ref.chapter) return bookName;
  if (!ref.verseStart) return `${bookName} ${ref.chapter}`;
  if (ref.verseEnd && ref.verseEnd > ref.verseStart) {
    return `${bookName} ${ref.chapter}:${ref.verseStart}-${ref.verseEnd}`;
  }
  return `${bookName} ${ref.chapter}:${ref.verseStart}`;
}

/**
 * Validates a reference against canonical chapter counts and optional verseCountLookup(bookId, chapter).
 */
export function validateReference(ref, getVerseCount = null) {
  const book = BOOKS_BY_ID.get(ref.bookId);
  if (!book) return { valid: false, reason: `Unknown book "${ref.bookId}"` };
  if (!ref.chapter || ref.chapter < 1 || ref.chapter > book.chapters) {
    return {
      valid: false,
      reason: `${book.name} has ${book.chapters} chapter${book.chapters === 1 ? '' : 's'} (requested ${ref.chapter}).`,
      maxChapter: book.chapters
    };
  }
  if (ref.verseStart !== null && ref.verseStart !== undefined) {
    if (ref.verseStart < 1) {
      return { valid: false, reason: 'Verse number must be at least 1.' };
    }
    if (typeof getVerseCount === 'function') {
      const maxVerse = getVerseCount(book.id, ref.chapter);
      if (maxVerse !== null && maxVerse !== undefined) {
        if (ref.verseStart > maxVerse) {
          return {
            valid: false,
            reason: `${book.name} ${ref.chapter} has ${maxVerse} verses (requested verse ${ref.verseStart}).`,
            maxVerse
          };
        }
        if (ref.verseEnd && ref.verseEnd > maxVerse) {
          return {
            valid: false,
            reason: `${book.name} ${ref.chapter} has ${maxVerse} verses (requested up to verse ${ref.verseEnd}).`,
            maxVerse
          };
        }
      }
    }
  }
  return { valid: true };
}

/**
 * Main parser entry point.
 * @param {string} rawText - Voice transcript or manual reference input.
 * @param {object} [options]
 * @param {number} [options.speechConfidence=1] - Optional Web Speech API confidence (0..1).
 * @param {Function} [options.getVerseCount] - Optional callback (bookId, chapter) => number|null.
 * @returns {object} Parsed result: command | reference | ambiguous | not_found
 */
export function parseVoiceInput(rawText, options = {}) {
  const { speechConfidence = 1, getVerseCount = null } = options;
  const raw = String(rawText || '').trim();
  if (!raw) {
    return { type: 'not_found', raw, reason: 'Empty input', suggestions: [] };
  }

  // 1. Check navigation commands first
  const command = parseCommand(raw);
  if (command) {
    return {
      ...command,
      confidence: Number((command.confidence * Math.max(0.5, speechConfidence)).toFixed(3))
    };
  }

  // 2. Split into book phrase and reference numbers
  const { bookTokens, refTokens } = extractBookAndNumbers(raw);
  const bookPhrase = bookTokens.join(' ').trim();

  if (!bookPhrase) {
    return {
      type: 'not_found',
      raw,
      reason: 'Could not find a Bible book name in what was heard.',
      suggestions: []
    };
  }

  // 3. Match book name (exact + alias + fuzzy)
  const matches = matchBook(bookPhrase, { limit: 5 });
  if (matches.length === 0 || matches[0].score < SUGGESTION_THRESHOLD) {
    return {
      type: 'not_found',
      raw,
      reason: `No book matched "${bookPhrase}".`,
      suggestions: []
    };
  }

  const top = matches[0];
  const nums = parseReferenceNumbers(refTokens, top.book);

  // Build suggestion list from top book matches (with parsed numbers preserved when valid)
  const buildSuggestions = (candidates, overrideNums = nums) => {
    const out = [];
    for (const c of candidates) {
      if (c.score < SUGGESTION_THRESHOLD) continue;
      const candidateNums = parseReferenceNumbers(refTokens, c.book);
      const chapter = candidateNums.chapter ?? overrideNums.chapter ?? 1;
      const verseStart = candidateNums.verseStart ?? 1;
      const verseEnd = candidateNums.verseEnd ?? verseStart;
      const clampedChapter = Math.min(Math.max(1, chapter), c.book.chapters);
      let clampedStart = verseStart;
      let clampedEnd = verseEnd;
      if (typeof getVerseCount === 'function') {
        const maxV = getVerseCount(c.book.id, clampedChapter);
        if (maxV) {
          clampedStart = Math.min(Math.max(1, clampedStart), maxV);
          clampedEnd = Math.min(Math.max(clampedStart, clampedEnd), maxV);
        }
      }
      const ref = {
        bookId: c.book.id,
        bookName: c.book.name,
        teName: c.book.teName,
        chapter: clampedChapter,
        verseStart: clampedStart,
        verseEnd: clampedEnd
      };
      out.push({
        reference: ref,
        label: formatReference(ref, { language: 'en' }),
        teLabel: formatReference(ref, { language: 'te' }),
        score: Number(c.score.toFixed(3))
      });
    }
    return out;
  };

  // Need at least a chapter number to display automatically
  if (nums.chapter === null) {
    return {
      type: 'ambiguous',
      raw,
      reason: `Heard "${top.book.name}", please include a chapter and verse.`,
      confidence: Number((top.score * speechConfidence).toFixed(3)),
      suggestions: buildSuggestions(matches.slice(0, 3), { chapter: 1, verseStart: 1, verseEnd: 1 })
    };
  }

  const verseStart = nums.verseStart ?? 1;
  const verseEnd = nums.verseEnd ?? verseStart;
  const reference = {
    bookId: top.book.id,
    bookName: top.book.name,
    teName: top.book.teName,
    chapter: nums.chapter,
    verseStart,
    verseEnd
  };

  // Validate chapter and verse existence
  const validation = validateReference(reference, getVerseCount);
  if (!validation.valid) {
    const suggestions = [];
    // Suggest clamped verse in same chapter if only verse overflowed
    if (validation.maxVerse && reference.chapter >= 1 && reference.chapter <= top.book.chapters) {
      const clampedRef = {
        ...reference,
        verseStart: Math.min(reference.verseStart, validation.maxVerse),
        verseEnd: Math.min(reference.verseEnd, validation.maxVerse)
      };
      suggestions.push({
        reference: clampedRef,
        label: formatReference(clampedRef, { language: 'en' }),
        teLabel: formatReference(clampedRef, { language: 'te' }),
        score: 0.85
      });
    }
    // Suggest chapter 1:1 if chapter overflowed
    if (validation.maxChapter) {
      const clampedRef = {
        ...reference,
        chapter: validation.maxChapter,
        verseStart: 1,
        verseEnd: 1
      };
      suggestions.push({
        reference: clampedRef,
        label: formatReference(clampedRef, { language: 'en' }),
        teLabel: formatReference(clampedRef, { language: 'te' }),
        score: 0.7
      });
    }
    // Include other close book matches that CAN accept that chapter/verse
    for (const c of matches.slice(1, 4)) {
      if (reference.chapter <= c.book.chapters) {
        const altRef = {
          bookId: c.book.id,
          bookName: c.book.name,
          teName: c.book.teName,
          chapter: reference.chapter,
          verseStart: reference.verseStart,
          verseEnd: reference.verseEnd
        };
        if (validateReference(altRef, getVerseCount).valid) {
          suggestions.push({
            reference: altRef,
            label: formatReference(altRef, { language: 'en' }),
            teLabel: formatReference(altRef, { language: 'te' }),
            score: Number(c.score.toFixed(3))
          });
        }
      }
    }

    return {
      type: 'not_found',
      raw,
      reason: validation.reason,
      reference,
      confidence: Number((top.score * speechConfidence).toFixed(3)),
      suggestions
    };
  }

  // Combine book match score with Web Speech API confidence
  const combinedConfidence = Number(
    (top.score * (speechConfidence >= 0 ? Math.min(1, Math.max(0.35, speechConfidence)) : 1)).toFixed(3)
  );

  // Check if second candidate is very close (ambiguous non-exact match)
  const second = matches[1];
  const closeAmbiguity = !top.exact && second && second.score >= top.score - 0.06 && second.score >= 0.65;

  if (closeAmbiguity || combinedConfidence < HIGH_CONFIDENCE_THRESHOLD) {
    return {
      type: 'ambiguous',
      raw,
      reason: closeAmbiguity
        ? `Did you mean ${top.book.name} or ${second.book.name}?`
        : `Low confidence match for "${raw}". Please confirm.`,
      confidence: combinedConfidence,
      reference,
      suggestions: buildSuggestions(matches.slice(0, 4))
    };
  }

  return {
    type: 'reference',
    raw,
    reference,
    exact: top.exact,
    confidence: combinedConfidence,
    label: formatReference(reference, { language: 'en' }),
    teLabel: formatReference(reference, { language: 'te' }),
    suggestions: matches.slice(1, 3)
      .filter((m) => m.score >= 0.65)
      .map((m) => {
        const altRef = {
          bookId: m.book.id,
          bookName: m.book.name,
          teName: m.book.teName,
          chapter: Math.min(reference.chapter, m.book.chapters),
          verseStart: reference.verseStart,
          verseEnd: reference.verseEnd
        };
        return {
          reference: altRef,
          label: formatReference(altRef, { language: 'en' }),
          teLabel: formatReference(altRef, { language: 'te' }),
          score: Number(m.score.toFixed(3))
        };
      })
  };
}

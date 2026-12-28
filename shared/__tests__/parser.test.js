import { describe, it, expect } from 'vitest';
import { parseVoiceInput, parseCommand, matchBook, formatReference } from '../parser.js';
import { convertNumberWords } from '../numbers.js';

// Mock verse counts for a few chapters (counts only — zero verse text).
const MOCK_VERSE_COUNTS = {
  'JHN:3': 36,
  '1CO:13': 13,
  'PSA:23': 6,
  'PSA:119': 176,
  'JUD:1': 25,
  'ROM:8': 39,
  'GEN:1': 31
};
const getVerseCount = (bookId, chapter) => MOCK_VERSE_COUNTS[`${bookId}:${chapter}`] ?? null;

describe('Voice Verse Reference Parser', () => {
  describe('English navigation commands', () => {
    it('recognizes next verse variants', () => {
      for (const phrase of ['next verse', 'next', 'go to next verse', 'Next one']) {
        const res = parseVoiceInput(phrase);
        expect(res.type).toBe('command');
        expect(res.command).toBe('next');
      }
    });

    it('recognizes previous verse variants', () => {
      for (const phrase of ['previous verse', 'previous', 'prev', 'go back', 'last verse']) {
        const res = parseVoiceInput(phrase);
        expect(res.type).toBe('command');
        expect(res.command).toBe('previous');
      }
    });

    it('recognizes clear variants', () => {
      for (const phrase of ['clear', 'clear screen', 'blank', 'blackout', 'hide verse']) {
        const res = parseVoiceInput(phrase);
        expect(res.type).toBe('command');
        expect(res.command).toBe('clear');
      }
    });
  });

  describe('Telugu navigation commands', () => {
    it('recognizes Telugu next/previous/clear commands', () => {
      expect(parseCommand('తర్వాత వచనం')?.command).toBe('next');
      expect(parseCommand('తరువాతి వచనం')?.command).toBe('next');
      expect(parseCommand('ముందు వచనం')?.command).toBe('previous');
      expect(parseCommand('మునుపటి వచనం')?.command).toBe('previous');
      expect(parseCommand('క్లియర్')?.command).toBe('clear');
      expect(parseCommand('తొలగించు')?.command).toBe('clear');
    });
  });

  describe('English reference parsing', () => {
    it('parses "John 3 16"', () => {
      const res = parseVoiceInput('John 3 16', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16
      });
      expect(formatReference(res.reference)).toBe('John 3:16');
    });

    it('parses "John chapter 3 verse 16"', () => {
      const res = parseVoiceInput('John chapter 3 verse 16', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16
      });
    });

    it('parses colon and hyphen notation "John 3:16-18"', () => {
      const res = parseVoiceInput('John 3:16-18', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'JHN', chapter: 3, verseStart: 16, verseEnd: 18
      });
      expect(formatReference(res.reference)).toBe('John 3:16-18');
    });

    it('parses "First Corinthians 13 4 to 7"', () => {
      const res = parseVoiceInput('First Corinthians 13 4 to 7', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: '1CO', chapter: 13, verseStart: 4, verseEnd: 7
      });
      expect(formatReference(res.reference)).toBe('1 Corinthians 13:4-7');
    });

    it('parses Roman numeral and spoken numbers "I Cor thirteen four through seven"', () => {
      const res = parseVoiceInput('I Cor thirteen four through seven', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: '1CO', chapter: 13, verseStart: 4, verseEnd: 7
      });
    });

    it('handles Psalm 119 105 and spoken "one hundred and nineteen"', () => {
      const res = parseVoiceInput('Psalms one hundred and nineteen verse one hundred and five', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'PSA', chapter: 119, verseStart: 105, verseEnd: 105
      });
    });

    it('handles conversational prefixes "Turn to Romans 8 28"', () => {
      const res = parseVoiceInput('Turn to Romans 8 28', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'ROM', chapter: 8, verseStart: 28, verseEnd: 28
      });
    });

    it('handles single-chapter books like "Jude 14"', () => {
      const res = parseVoiceInput('Jude 14', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'JUD', chapter: 1, verseStart: 14, verseEnd: 14
      });
    });
  });

  describe('Telugu reference & number word parsing', () => {
    it('converts Telugu number words accurately', () => {
      expect(convertNumberWords(['మూడు', 'పదహారు'])).toEqual(['3', '16']);
      expect(convertNumberWords(['ఇరవై', 'మూడు'])).toEqual(['23']);
      expect(convertNumberWords(['నూట', 'పంతొమ్మిది'])).toEqual(['119']);
    });

    it('parses "యోహాను 3 16"', () => {
      const res = parseVoiceInput('యోహాను 3 16', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16
      });
      expect(formatReference(res.reference, { language: 'te' })).toBe('యోహాను 3:16');
    });

    it('parses "యోహాను అధ్యాయం మూడు వచనం పదహారు"', () => {
      const res = parseVoiceInput('యోహాను అధ్యాయం మూడు వచనం పదహారు', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16
      });
    });

    it('parses "మొదటి కొరింథీయులకు 13 4 నుండి 7"', () => {
      const res = parseVoiceInput('మొదటి కొరింథీయులకు 13 4 నుండి 7', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: '1CO', chapter: 13, verseStart: 4, verseEnd: 7
      });
    });

    it('parses "కీర్తనలు ఇరవై మూడు ఒకటి"', () => {
      const res = parseVoiceInput('కీర్తనలు ఇరవై మూడు ఒకటి', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'PSA', chapter: 23, verseStart: 1, verseEnd: 1
      });
    });

    it('parses Telugu digits "యోహాను ౩ ౧౬"', () => {
      const res = parseVoiceInput('యోహాను ౩ ౧౬', { getVerseCount });
      expect(res.type).toBe('reference');
      expect(res.reference).toMatchObject({
        bookId: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16
      });
    });
  });

  describe('Fuzzy matching & common speech misrecognitions', () => {
    it('matches common English misrecognitions', () => {
      expect(matchBook('jon')[0].book.id).toBe('JHN');
      expect(matchBook('palm')[0].book.id).toBe('PSA');
      expect(matchBook('jenesis')[0].book.id).toBe('GEN');
      expect(matchBook('revelations')[0].book.id).toBe('REV');
      expect(matchBook('fillipians')[0].book.id).toBe('PHP');
    });

    it('handles misspelled book inside full reference', () => {
      const res = parseVoiceInput('Corinthian 13 4', { getVerseCount });
      // Should match or suggest 1CO/2CO cleanly
      expect(['reference', 'ambiguous']).toContain(res.type);
      const bookId = res.reference?.bookId || res.suggestions?.[0]?.reference?.bookId;
      expect(['1CO', '2CO']).toContain(bookId);
    });
  });

  describe('Safety: low confidence, missing chapter/verse, and nonexistent references', () => {
    it('returns ambiguous with suggestions when speech confidence is low', () => {
      const res = parseVoiceInput('John 3 16', { speechConfidence: 0.4, getVerseCount });
      expect(res.type).toBe('ambiguous');
      expect(res.suggestions.length).toBeGreaterThan(0);
      expect(res.suggestions[0].reference.bookId).toBe('JHN');
    });

    it('returns not_found with clamped suggestion for out-of-range verse', () => {
      const res = parseVoiceInput('John 3 99', { getVerseCount });
      expect(res.type).toBe('not_found');
      expect(res.reason).toMatch(/36 verses/);
      expect(res.suggestions.length).toBeGreaterThan(0);
      expect(res.suggestions[0].reference.verseStart).toBe(36);
    });

    it('returns not_found with suggestion for out-of-range chapter', () => {
      const res = parseVoiceInput('John 99 1', { getVerseCount });
      expect(res.type).toBe('not_found');
      expect(res.reason).toMatch(/21 chapters/);
      expect(res.suggestions.length).toBeGreaterThan(0);
    });

    it('returns ambiguous when only a book name is spoken', () => {
      const res = parseVoiceInput('Psalms', { getVerseCount });
      expect(res.type).toBe('ambiguous');
      expect(res.suggestions.length).toBeGreaterThan(0);
    });

    it('returns not_found for unrelated speech', () => {
      const res = parseVoiceInput('testing microphone check one two', { getVerseCount });
      expect(res.type).toBe('not_found');
    });
  });
});

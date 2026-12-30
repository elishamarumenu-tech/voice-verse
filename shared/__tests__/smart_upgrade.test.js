import { describe, it, expect } from 'vitest';
import { openDatabase, saveBibleToDb } from '../../server/src/db.js';
import {
  hashPassword,
  verifyPassword,
  createSession,
  getUserFromToken,
  createPasswordResetToken,
  consumePasswordResetToken
} from '../../server/src/auth.js';
import { VerseMatcher } from '../../server/src/verseMatcher.js';

describe('Permanent SQLite Bible Protection (DB-level triggers)', () => {
  it('blocks DELETE and UPDATE on Bibles and verses at the database level', () => {
    const db = openDatabase(':memory:');
    saveBibleToDb(db, {
      id: 'te',
      language: 'te',
      name: 'Telugu Bible Fixture',
      books: [
        { id: 'PSA', order: 19, chapters: Array.from({ length: 23 }, (_, i) => (i === 22 ? ['యెహోవా నా కాపరి. నాకు ఏ లోటూ లేదు.'] : [])) }
      ]
    });

    // Attempting direct SQL delete on translation MUST fail
    expect(() => db.prepare('DELETE FROM bibles WHERE id = ?').run('te')).toThrow(/permanently protected/i);

    // Attempting direct SQL delete on verse MUST fail
    expect(() => db.prepare('DELETE FROM bible_verses WHERE translation_id = ?').run('te')).toThrow(/cannot be deleted/i);

    // Attempting direct SQL update on verse MUST fail
    expect(() => db.prepare("UPDATE bible_verses SET text = 'tampered' WHERE translation_id = 'te'").run()).toThrow(/cannot be modified/i);

    // Verify original verse is completely untouched
    const row = db.prepare("SELECT text FROM bible_verses WHERE translation_id = 'te' AND book_id = 'PSA' AND chapter = 23 AND verse = 1").get();
    expect(row.text).toBe('యెహోవా నా కాపరి. నాకు ఏ లోటూ లేదు.');
  });
});

describe('Authentication, Password Hashing & Reset Flow', () => {
  it('hashes and verifies passwords with scrypt securely', () => {
    const hash = hashPassword('ChurchPass!2026');
    expect(hash.startsWith('scrypt:')).toBe(true);
    expect(verifyPassword('ChurchPass!2026', hash)).toBe(true);
    expect(verifyPassword('WrongPassword', hash)).toBe(false);
  });

  it('creates sessions, resets password, and invalidates old sessions', () => {
    const db = openDatabase(':memory:');
    const ins = db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'user')")
      .run('Test User', 'user@example.com', hashPassword('InitialPass123'));
    const userId = Number(ins.lastInsertRowid);

    const session = createSession(db, userId, true);
    expect(getUserFromToken(db, session.rawToken)?.email).toBe('user@example.com');

    const reset = createPasswordResetToken(db, userId);
    const result = consumePasswordResetToken(db, reset.rawToken, 'NewStrongPass!9');
    expect(result.ok).toBe(true);

    // Old session MUST be invalidated after password reset
    expect(getUserFromToken(db, session.rawToken)).toBeNull();

    // Reset token MUST be single-use
    expect(consumePasswordResetToken(db, reset.rawToken, 'AnotherPass!1').ok).toBe(false);

    // New password works
    const updated = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
    expect(verifyPassword('NewStrongPass!9', updated.password_hash)).toBe(true);
  });
});

describe('Automatic Spoken Telugu Bible Verse Matcher', () => {
  const matcher = new VerseMatcher();
  matcher.buildIndex([
    { language: 'te', book_id: 'PSA', chapter: 23, verse: 1, text: 'యెహోవా నా కాపరి. నాకు ఏ లోటూ లేదు.' },
    { language: 'te', book_id: 'JHN', chapter: 3, verse: 16, text: 'దేవుడు లోకాన్ని ఎంతో ప్రేమించాడు. అందుకే ఆయన తన ఏకైక కుమారుణ్ణి ఈ లోకానికి ఇచ్చాడు.' },
    { language: 'te', book_id: 'PHP', chapter: 4, verse: 13, text: 'నన్ను బలపరిచే క్రీస్తు ద్వారా నేను అన్నీ చేయగలను.' },
    { language: 'en', book_id: 'PSA', chapter: 23, verse: 1, text: 'The LORD is my shepherd; I shall not want.' }
  ]);

  it('auto-detects spoken traditional Telugu Psalm 23:1 without reference', () => {
    const res = matcher.match('యెహోవా నా కాపరి నాకు లేమి కలుగదు', { language: 'te' });
    expect(res.best).not.toBeNull();
    expect(res.best.bookId).toBe('PSA');
    expect(res.best.chapter).toBe(23);
    expect(res.best.verse).toBe(1);
    expect(res.confidence).toBeGreaterThanOrEqual(0.6);
  });

  it('auto-detects partial Telugu verse John 3:16', () => {
    const res = matcher.match('దేవుడు లోకాన్ని ఎంతో ప్రేమించాడు', { language: 'te' });
    expect(res.best).not.toBeNull();
    expect(res.best.bookId).toBe('JHN');
    expect(res.best.chapter).toBe(3);
    expect(res.best.verse).toBe(16);
  });

  it('handles minor Telugu spelling/pronunciation errors', () => {
    const res = matcher.match('యహొవ నా కాపర', { language: 'te' });
    expect(res.best).not.toBeNull();
    expect(res.best.bookId).toBe('PSA');
    expect(res.best.chapter).toBe(23);
    expect(res.best.verse).toBe(1);
  });

  it('returns none for unrelated speech', () => {
    const res = matcher.match('హలో మైక్ టెస్టింగ్ ఒకటి రెండు మూడు', { language: 'te' });
    expect(res.best).toBeNull();
    expect(res.matchType).toBe('none');
  });
});

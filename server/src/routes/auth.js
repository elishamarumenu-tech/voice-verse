import express from 'express';
import { getDb, logAudit } from '../db.js';
import {
  clearSessionCookie,
  consumePasswordResetToken,
  createPasswordResetToken,
  createSession,
  hashPassword,
  hashToken,
  rateLimit,
  requireAuth,
  sanitizeUser,
  sendResetEmail,
  setSessionCookie,
  validateEmail,
  validatePassword,
  verifyPassword
} from '../auth.js';

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 60_000, max: 25 });

router.post('/register', authLimiter, (req, res) => {
  const db = getDb();
  const name = String(req.body?.name || '').trim();
  const emailCheck = validateEmail(req.body?.email);
  const pwCheck = validatePassword(req.body?.password);
  const remember = req.body?.remember !== false;

  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
  }
  if (!emailCheck.ok) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!pwCheck.ok) {
    return res.status(400).json({ error: pwCheck.error });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(emailCheck.email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  // First account ever registered becomes Admin ONLY if no Admin exists yet;
  // every subsequent account is strictly a normal 'user' (read/search/voice only).
  const adminCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'").get().cnt;
  const role = adminCount === 0 ? 'admin' : 'user';

  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(name, emailCheck.email, hashPassword(req.body.password), role);

  const userId = Number(result.lastInsertRowid);
  const { rawToken } = createSession(db, userId, remember);
  setSessionCookie(res, rawToken, remember);
  logAudit(db, userId, 'user_registered', { email: emailCheck.email, role });

  const user = sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(userId));
  res.status(201).json({
    ok: true,
    user,
    token: rawToken,
    message: role === 'admin'
      ? 'Admin account created! You can manage the Telugu Bible and upload translations.'
      : 'Account created successfully! Welcome to Voice Verse.'
  });
});

router.post('/login', authLimiter, (req, res) => {
  const db = getDb();
  const emailCheck = validateEmail(req.body?.email);
  const password = String(req.body?.password || '');
  const remember = req.body?.remember !== false;

  if (!emailCheck.ok || !password) {
    return res.status(400).json({ error: 'Please enter a valid email and password.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(emailCheck.email);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const { rawToken } = createSession(db, row.id, remember);
  setSessionCookie(res, rawToken, remember);
  logAudit(db, row.id, 'user_login', { remember });

  res.json({
    ok: true,
    user: sanitizeUser(row),
    token: rawToken,
    message: `Welcome back, ${row.name}!`
  });
});

router.post('/logout', (req, res) => {
  const db = getDb();
  if (req.sessionToken) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(req.sessionToken));
  }
  clearSessionCookie(res);
  res.json({ ok: true, message: 'Signed out successfully.' });
});

router.get('/me', (req, res) => {
  res.json({ ok: true, user: req.user || null });
});

router.patch('/profile', requireAuth, (req, res) => {
  const db = getDb();
  const name = req.body?.name !== undefined ? String(req.body.name).trim() : req.user.name;
  const themePreference = req.body?.themePreference === 'light' ? 'light' : (req.body?.themePreference === 'dark' ? 'dark' : req.user.themePreference);

  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
  }

  db.prepare(
    "UPDATE users SET name = ?, theme_preference = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(name, themePreference, req.user.id);

  const updated = sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id));
  res.json({ ok: true, user: updated, message: 'Profile updated.' });
});

router.post('/forgot-password', authLimiter, async (req, res) => {
  const db = getDb();
  const emailCheck = validateEmail(req.body?.email);
  if (!emailCheck.ok) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const row = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(emailCheck.email);
  // Always return a generic success message to prevent email enumeration
  const genericMsg = 'If an account exists for that email, a password reset link has been sent.';
  if (!row) {
    return res.json({ ok: true, message: genericMsg });
  }

  const { rawToken } = createPasswordResetToken(db, row.id);
  const originHeader = req.get('origin') || (req.get('referer') ? new URL(req.get('referer')).origin : null);
  const origin = process.env.APP_PUBLIC_URL || originHeader || `${req.protocol}://${req.get('host')}`;
  const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const mailResult = await sendResetEmail({ to: row.email, name: row.name, resetUrl });

  logAudit(db, row.id, 'password_reset_requested', { mailSent: mailResult.sent });

  const response = { ok: true, message: genericMsg };
  // Never leak reset URLs in production when SMTP is configured
  if (!mailResult.sent && process.env.NODE_ENV !== 'production') {
    response.devResetUrl = resetUrl;
    response.devNotice = 'SMTP is not configured locally. Use this direct reset link for testing.';
  }
  res.json(response);
});

router.post('/reset-password', authLimiter, (req, res) => {
  const db = getDb();
  const token = String(req.body?.token || '').trim();
  const pwCheck = validatePassword(req.body?.password);
  if (!token) {
    return res.status(400).json({ error: 'Reset token is missing.' });
  }
  if (!pwCheck.ok) {
    return res.status(400).json({ error: pwCheck.error });
  }

  const result = consumePasswordResetToken(db, token, req.body.password);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }
  res.json({ ok: true, message: 'Password updated! You can now sign in with your new password.' });
});

// ---- Per-user saved data (history & favourites) ----

router.get('/saved', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db.prepare(
    `SELECT * FROM user_saved_verses WHERE user_id = ? ORDER BY created_at DESC LIMIT 80`
  ).all(req.user.id);

  const mapItem = (r) => ({
    reference: {
      bookId: r.book_id,
      bookName: r.label.replace(/\s+\d+:\d+(?:-\d+)?$/, ''),
      teName: (r.te_label || '').replace(/\s+\d+:\d+(?:-\d+)?$/, ''),
      chapter: r.chapter,
      verseStart: r.verse_start,
      verseEnd: r.verse_end
    },
    label: r.label,
    teLabel: r.te_label,
    verses: [{ number: r.verse_start, en: r.en_preview, te: r.te_preview }]
  });

  res.json({
    ok: true,
    history: rows.filter((r) => r.kind === 'history').map(mapItem),
    favourites: rows.filter((r) => r.kind === 'favourite').map(mapItem)
  });
});

router.post('/saved/history', requireAuth, (req, res) => {
  const db = getDb();
  const v = req.body?.verse;
  if (!v?.reference?.bookId || !v?.label) {
    return res.status(400).json({ error: 'Invalid verse payload.' });
  }
  const r = v.reference;
  const first = v.verses?.[0] || {};
  db.prepare(
    `INSERT INTO user_saved_verses (user_id, kind, book_id, chapter, verse_start, verse_end, label, te_label, en_preview, te_preview, created_at)
     VALUES (?, 'history', ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, kind, book_id, chapter, verse_start, verse_end)
     DO UPDATE SET created_at = datetime('now'), en_preview = excluded.en_preview, te_preview = excluded.te_preview`
  ).run(
    req.user.id,
    r.bookId,
    r.chapter,
    r.verseStart,
    r.verseEnd || r.verseStart,
    v.label,
    v.teLabel || '',
    first.en || null,
    first.te || null
  );
  res.json({ ok: true });
});

router.delete('/saved/history', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare("DELETE FROM user_saved_verses WHERE user_id = ? AND kind = 'history'").run(req.user.id);
  res.json({ ok: true });
});

router.post('/saved/favourite', requireAuth, (req, res) => {
  const db = getDb();
  const v = req.body?.verse;
  if (!v?.reference?.bookId || !v?.label) {
    return res.status(400).json({ error: 'Invalid verse payload.' });
  }
  const r = v.reference;
  const existing = db.prepare(
    `SELECT id FROM user_saved_verses
      WHERE user_id = ? AND kind = 'favourite' AND book_id = ? AND chapter = ? AND verse_start = ? AND verse_end = ?`
  ).get(req.user.id, r.bookId, r.chapter, r.verseStart, r.verseEnd || r.verseStart);

  if (existing) {
    db.prepare('DELETE FROM user_saved_verses WHERE id = ?').run(existing.id);
    return res.json({ ok: true, favourited: false });
  }

  const first = v.verses?.[0] || {};
  db.prepare(
    `INSERT INTO user_saved_verses (user_id, kind, book_id, chapter, verse_start, verse_end, label, te_label, en_preview, te_preview)
     VALUES (?, 'favourite', ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    req.user.id,
    r.bookId,
    r.chapter,
    r.verseStart,
    r.verseEnd || r.verseStart,
    v.label,
    v.teLabel || '',
    first.en || null,
    first.te || null
  );
  res.json({ ok: true, favourited: true });
});

export default router;

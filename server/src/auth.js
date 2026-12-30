/**
 * Authentication, scrypt password hashing, session cookies, password resets,
 * role-based middleware, and simple rate limiting using Node built-in crypto.
 */
import crypto from 'node:crypto';
import net from 'node:net';
import tls from 'node:tls';
import { getDb, logAudit } from './db.js';

export const SESSION_COOKIE_NAME = 'vv_session';
const SESSION_TTL_SHORT_MS = 24 * 60 * 60 * 1000;       // 24 hours
const SESSION_TTL_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const RESET_TTL_MS = 30 * 60 * 1000;                    // 30 minutes

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(hex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function validateEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) && clean.length <= 254;
  return { ok, email: clean };
}

export function validatePassword(password) {
  const pw = String(password || '');
  if (pw.length < 8) return { ok: false, error: 'Password must be at least 8 characters long.' };
  if (pw.length > 128) return { ok: false, error: 'Password is too long.' };
  return { ok: true };
}

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    themePreference: row.theme_preference || 'dark',
    createdAt: row.created_at
  };
}

export function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of String(cookieHeader).split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    map[key] = decodeURIComponent(val);
  }
  return map;
}

export function extractSessionToken(req) {
  const auth = req.headers.authorization;
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function setSessionCookie(res, token, remember = true) {
  const maxAgeSec = Math.floor((remember ? SESSION_TTL_REMEMBER_MS : SESSION_TTL_SHORT_MS) / 1000);
  const secureFlag = process.env.NODE_ENV === 'production' && process.env.FORCE_INSECURE_COOKIE !== 'true'
    ? '; Secure'
    : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secureFlag}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

export function createSession(db, userId, remember = true) {
  const rawToken = generateToken(32);
  const tokenHash = hashToken(rawToken);
  const ttl = remember ? SESSION_TTL_REMEMBER_MS : SESSION_TTL_SHORT_MS;
  const expiresAt = new Date(Date.now() + ttl).toISOString();

  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt
  );
  return { rawToken, expiresAt };
}

export function getUserFromToken(db, rawToken) {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const row = db.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.theme_preference, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`
  ).get(tokenHash);

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return sanitizeUser(row);
}

export function createPasswordResetToken(db, userId) {
  const rawToken = generateToken(24);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TTL_MS).toISOString();

  // Invalidate prior unused reset tokens for this user
  db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(userId);
  db.prepare(
    'INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)'
  ).run(tokenHash, userId, expiresAt);

  return { rawToken, expiresAt };
}

export function consumePasswordResetToken(db, rawToken, newPassword) {
  const tokenHash = hashToken(rawToken);
  const row = db.prepare(
    'SELECT token_hash, user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?'
  ).get(tokenHash);

  if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) {
    return { ok: false, error: 'This password reset link is invalid or has expired.' };
  }

  const newHash = hashPassword(newPassword);
  db.exec('BEGIN TRANSACTION;');
  try {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(newHash, row.user_id);
    db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE token_hash = ?").run(tokenHash);
    // Revoke all old sessions after password reset
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);
    db.exec('COMMIT;');
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch {}
    throw err;
  }

  logAudit(db, row.user_id, 'password_reset_completed', 'Password reset via email token');
  return { ok: true, userId: row.user_id };
}

/**
 * Optional env-based admin bootstrap — zero hardcoded passwords.
 */
export function ensureEnvAdmin(db) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'Voice Verse Admin';
  if (!email || !password) return;

  const existing = db.prepare('SELECT id, role FROM users WHERE email = ?').get(email);
  if (existing) {
    if (existing.role !== 'admin') {
      db.prepare("UPDATE users SET role = 'admin', updated_at = datetime('now') WHERE id = ?").run(existing.id);
    }
    return;
  }
  const hash = hashPassword(password);
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')").run(name, email, hash);
  console.log(`Bootstrapped Admin account for ${email} from environment variables.`);
}

/**
 * Minimal SMTP email sender (zero external dependencies) when SMTP_HOST is set.
 * Falls back cleanly in local dev mode so password resets can still be tested.
 */
export async function sendResetEmail({ to, name, resetUrl }) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user || 'no-reply@voiceverse.local';

  if (!host || !user || !pass) {
    console.log(`[Password Reset - No SMTP configured] Reset link for ${to}: ${resetUrl}`);
    return { sent: false, mode: 'dev-preview' };
  }

  // Minimal TLS/PLAIN SMTP delivery for standard providers (Gmail App Password, Brevo, Resend SMTP, etc.)
  return new Promise((resolve) => {
    const useTls = port === 465;
    const socket = useTls
      ? tls.connect({ host, port, servername: host })
      : net.connect({ host, port });

    socket.setTimeout(8000);
    let step = 0;
    const commands = [
      `EHLO voiceverse.local`,
      `AUTH LOGIN`,
      Buffer.from(user).toString('base64'),
      Buffer.from(pass).toString('base64'),
      `MAIL FROM:<${from}>`,
      `RCPT TO:<${to}>`,
      `DATA`,
      [
        `From: "Voice Verse" <${from}>`,
        `To: <${to}>`,
        `Subject: Reset your Voice Verse password`,
        `Content-Type: text/plain; charset=utf-8`,
        ``,
        `Hi ${name || 'there'},`,
        ``,
        `Reset your Voice Verse password using the link below (valid for 30 minutes):`,
        resetUrl,
        ``,
        `If you did not request this, you can safely ignore this email.`
      ].join('\r\n') + '\r\n.',
      `QUIT`
    ];

    let finished = false;
    const done = (result) => {
      if (finished) return;
      finished = true;
      try { socket.end(); } catch {}
      resolve(result);
    };

    socket.on('data', (buf) => {
      const text = buf.toString('utf8');
      if (text.startsWith('4') || text.startsWith('5')) {
        return done({ sent: false, error: text.trim() });
      }
      if (step < commands.length) {
        socket.write(commands[step] + '\r\n');
        step += 1;
      } else {
        done({ sent: true, mode: 'smtp' });
      }
    });
    socket.on('timeout', () => done({ sent: false, error: 'SMTP timeout' }));
    socket.on('error', (err) => done({ sent: false, error: err.message }));
  });
}

/**
 * Security headers middleware.
 */
export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
}

/**
 * Simple in-memory rate limiter for auth endpoints.
 */
const rateBuckets = new Map();
export function rateLimit({ windowMs = 60_000, max = 30 } = {}) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now - bucket.start > windowMs) {
      bucket = { start: now, count: 0 };
      rateBuckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    next();
  };
}

export function attachAuth(req, _res, next) {
  const db = getDb();
  const token = extractSessionToken(req);
  req.user = getUserFromToken(db, token);
  req.sessionToken = token;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please sign in to access this feature.' });
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please sign in as an Administrator.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Administrator permission required. Normal users cannot modify or delete Bible content.'
    });
  }
  next();
}

import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { getDb } from './db.js';
import { attachAuth, ensureEnvAdmin, securityHeaders } from './auth.js';
import { bibleStore } from './bibleStore.js';
import authRoutes from './routes/auth.js';
import bibleRoutes from './routes/bibles.js';
import importRoutes from './routes/import.js';
import themeRoutes from './routes/themes.js';
import { attachSocketHandlers } from './socket.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const UPLOADS_DIR = path.resolve(__dirname, '../data/uploads');
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

async function start() {
  const db = getDb();
  ensureEnvAdmin(db);

  const translations = await bibleStore.loadAll();
  console.log(
    `Loaded ${translations.length} permanently protected Bible translation(s) from SQLite:`,
    translations.map((t) => `${t.id} (${t.bookCount} books, ${t.verseCount} verses)`).join(', ') || 'none'
  );

  const corsOption = CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',');
  const app = express();
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(cors({ origin: corsOption, credentials: true }));
  app.use(express.json({ limit: '30mb' }));
  app.use(attachAuth);

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.use('/api/auth', authRoutes);
  app.use('/api', bibleRoutes);
  app.use('/api/import', importRoutes);
  app.use('/api/themes', themeRoutes);

  // Serve built frontend in production
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  let server;
  let protocol = 'http';
  if (process.env.SSL_CERT_PATH && process.env.SSL_KEY_PATH) {
    const key = fs.readFileSync(process.env.SSL_KEY_PATH);
    const cert = fs.readFileSync(process.env.SSL_CERT_PATH);
    server = https.createServer({ key, cert }, app);
    protocol = 'https';
  } else {
    server = http.createServer(app);
  }

  const io = new SocketIOServer(server, {
    cors: { origin: corsOption, credentials: true, methods: ['GET', 'POST'] }
  });
  attachSocketHandlers(io);

  server.listen(PORT, HOST, () => {
    console.log(`Voice Verse server listening on ${protocol}://${HOST}:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

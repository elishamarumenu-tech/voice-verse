# Voice Verse

A voice-controlled Bible verse presentation system for churches (similar to VerseVIEW), supporting **English (`en-IN`)** and **Telugu (`te-IN`)** with real-time projector sync, phone remote control, customizable themes, and bilingual display.

## Screens

- **`/control`** — Operator console: continuous mic toggle, live transcript, manual search box, book/chapter/verse dropdowns, live verse preview, Next/Previous/Clear, history & favourites, theme editor, QR pairing, keyboard shortcuts, and Telugu Bible JSON importer.
- **`/display`** — Full-screen projector / TV display: auto-fitting typography, smooth fade transitions, zero visible controls (double-click toggles fullscreen).
- **`/remote`** — Mobile-friendly remote with a large microphone button so a phone can control the display over HTTPS.

## Quick Start (Development)

```bash
npm install
npm run fetch:kjv    # Downloads & normalizes public-domain KJV (66 books, 31,102 verses)
npm run fetch:telugu # Downloads & normalizes open-licensed IRV Telugu 2019 (66 books, CC BY-SA 4.0)
npm test             # Runs Vitest unit tests for the voice reference parser
npm run dev          # Starts Express+Socket.IO server (:4000) and Vite frontend (:5173)
```

### Local HTTPS for Phone Microphone Testing

Phone browsers block microphone / Web Speech API access on plain HTTP (except `localhost`).

```bash
npm run dev:https
```

This serves the Vite app over HTTPS with a self-signed certificate (`@vitejs/plugin-basic-ssl`). Accept the certificate warning on your phone browser when opening `/remote?room=<code>`.

For native trusted TLS on the Node server (e.g. with [`mkcert`](https://github.com/FiloSottile/mkcert) or Let's Encrypt), set:

```env
SSL_CERT_PATH=/path/to/cert.pem
SSL_KEY_PATH=/path/to/key.pem
```

## Bible Translations & Attribution

Voice Verse **does not generate or invent any Bible verse text**.
- **English (`en_kjv.json`)**: King James Version (KJV) — public domain, normalized via `npm run fetch:kjv`.
- **Telugu (`te.json`)**: Indian Revised Version (IRV) Telugu 2019 — licensed under **CC BY-SA 4.0** by Bridge Connectivity Solutions (via `thiagobodruk/bible`), normalized via `npm run fetch:telugu` (66 books, 1,189 chapters, 30,934 verses).

To replace or add another Telugu (or other language) Bible JSON file, you can supply your own either:

1. **In the UI**: Open `/control` → click **Import Telugu JSON** → drop your JSON file → review the detected format, counts, and sample verse → click **Import & Save**.
2. **Via CLI**:
   ```bash
   npm run import:bible -- ./path/to/telugu.json --lang te --id te --name "Telugu Bible"
   ```

The importer auto-detects and normalizes:
- Array of books with `chapters: string[][]` (e.g., `thiagobodruk/bible`)
- Array/object of books with `{ chapters: [{ chapter, verses: [{ verse, text }] }] }`
- Nested map `{ "Book": { "1": { "1": "text" } } }`
- Flat verse array `[{ book, chapter, verse, text }]`

## Production Deployment (HTTPS)

1. Build the frontend:
   ```bash
   npm run build
   ```
2. Run the unified server (serves API, Socket.IO, and `client/dist`):
   ```bash
   PORT=4000 npm start
   ```
3. Terminate TLS in front of port `4000` using the included [`Caddyfile`](Caddyfile) (automatic Let's Encrypt), or deploy the included [`Dockerfile`](Dockerfile) to Render, Railway, or Fly.io.

## Keyboard Shortcuts (`/control`)

| Key | Action |
|---|---|
| `→` / `↓` / `Space` | Next verse |
| `←` / `↑` | Previous verse |
| `C` / `Esc` | Clear display |
| `M` | Toggle voice mic |
| `/` or `F` | Focus search box |
| `1` / `2` / `3` | Switch EN / తెలుగు / Both |
| `?` | Show shortcuts help |

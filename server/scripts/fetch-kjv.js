/**
 * Downloads the public-domain King James Version (KJV) JSON from thiagobodruk/bible
 * and converts it into Voice Verse's normalized per-translation JSON schema.
 *
 * Usage: node server/scripts/fetch-kjv.js
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeBibleJson } from '../src/importer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../data/bibles/en_kjv.json');

const KJV_URLS = [
  'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json'
];

async function main() {
  let rawText = null;
  let usedUrl = null;

  for (const url of KJV_URLS) {
    try {
      console.log(`Downloading public-domain KJV from ${url} ...`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      rawText = await res.text();
      usedUrl = url;
      break;
    } catch (err) {
      console.error(`Failed from ${url}: ${err.message}`);
    }
  }

  if (!rawText) {
    throw new Error('Could not download KJV JSON from any configured source.');
  }

  // Strip UTF-8 BOM if present
  const cleanText = rawText.replace(/^\uFEFF/, '');
  const parsed = JSON.parse(cleanText);

  const { bible, report } = normalizeBibleJson(parsed, {
    id: 'en_kjv',
    language: 'en',
    name: 'King James Version (KJV)',
    source: `public-domain (${usedUrl})`
  });

  if (report.bookCount !== 66) {
    throw new Error(`Expected 66 books in KJV, got ${report.bookCount}.`);
  }

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(bible), 'utf8');

  console.log(`Saved normalized KJV to ${OUTPUT_PATH}`);
  console.log(`Books: ${report.bookCount}, Chapters: ${report.chapterCount}, Verses: ${report.verseCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

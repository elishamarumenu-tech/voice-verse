/**
 * Downloads the open-licensed Telugu Bible JSON (Indian Revised Version Telugu 2019
 * from thiagobodruk/bible, or fallback from godlytalias/Bible-Database) and converts
 * it into Voice Verse's normalized per-translation JSON schema.
 *
 * Strictly downloads authentic text — never generates or invents verse text.
 *
 * Usage: node server/scripts/fetch-telugu.js
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeBibleJson } from '../src/importer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../data/bibles/te.json');

const TELUGU_SOURCES = [
  {
    name: 'Indian Revised Version (IRV) Telugu 2019',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/te_irvtel.json',
    license: 'CC BY-SA 4.0 (Bridge Connectivity Solutions / thiagobodruk/bible)'
  },
  {
    name: 'Telugu Bible',
    url: 'https://raw.githubusercontent.com/godlytalias/Bible-Database/master/Telugu/bible.json',
    license: 'godlytalias/Bible-Database'
  }
];

async function main() {
  let rawText = null;
  let used = null;

  for (const src of TELUGU_SOURCES) {
    try {
      console.log(`Trying Telugu Bible from ${src.url} ...`);
      const res = await fetch(src.url);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      rawText = await res.text();
      used = src;
      break;
    } catch (err) {
      console.error(`Failed from ${src.url}: ${err.message}`);
    }
  }

  if (!rawText || !used) {
    throw new Error('Could not download Telugu Bible JSON from any configured source.');
  }

  const cleanText = rawText.replace(/^\uFEFF/, '');
  const parsed = JSON.parse(cleanText);

  const { bible, report } = normalizeBibleJson(parsed, {
    id: 'te',
    language: 'te',
    name: used.name,
    source: `${used.license} (${used.url})`
  });

  if (report.bookCount === 0 || report.verseCount === 0) {
    throw new Error(`Invalid Telugu Bible payload: ${JSON.stringify(report)}`);
  }

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(bible), 'utf8');

  console.log(`Saved normalized Telugu Bible to ${OUTPUT_PATH}`);
  console.log(`Source : ${used.license}`);
  console.log(`Schema : ${report.detectedSchema}`);
  console.log(`Books  : ${report.bookCount}, Chapters: ${report.chapterCount}, Verses: ${report.verseCount}`);
  if (report.sample) {
    console.log(`Sample (${report.sample.reference}): ${report.sample.text}`);
  }
  if (report.warnings?.length) {
    console.warn('Warnings:', report.warnings);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

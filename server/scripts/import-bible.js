/**
 * CLI importer for user-supplied Telugu (or other language) Bible JSON files.
 *
 * Example:
 *   npm run import:bible -- ./path/to/telugu.json --lang te --id te --name "Telugu Bible"
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeBibleJson } from '../src/importer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIBLES_DIR = path.resolve(__dirname, '../data/bibles');

function parseArgs(argv) {
  const args = { file: null, lang: 'te', id: null, name: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--lang' || a === '-l') args.lang = argv[++i];
    else if (a === '--id') args.id = argv[++i];
    else if (a === '--name' || a === '-n') args.name = argv[++i];
    else if (!args.file) args.file = a;
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.file) {
    console.error('Usage: node server/scripts/import-bible.js <path-to-json> [--lang te] [--id te] [--name "Telugu Bible"]');
    process.exit(1);
  }

  const filePath = path.resolve(process.cwd(), args.file);
  const raw = (await fs.readFile(filePath, 'utf8')).replace(/^\uFEFF/, '');
  const json = JSON.parse(raw);

  const id = args.id || (args.lang === 'te' ? 'te' : path.basename(filePath, path.extname(filePath)));
  const name = args.name || (args.lang === 'te' ? 'Telugu Bible' : id);

  const { bible, report } = normalizeBibleJson(json, {
    id,
    language: args.lang,
    name,
    source: `cli-import (${path.basename(filePath)})`
  });

  if (report.bookCount === 0 || report.verseCount === 0) {
    console.error('Import aborted: no valid books or verses found.');
    console.error(JSON.stringify(report, null, 2));
    process.exit(1);
  }

  await fs.mkdir(BIBLES_DIR, { recursive: true });
  const outPath = path.join(BIBLES_DIR, `${bible.id}.json`);
  await fs.writeFile(outPath, JSON.stringify(bible), 'utf8');

  console.log(`Imported successfully -> ${outPath}`);
  console.log(`Schema detected : ${report.detectedSchema}`);
  console.log(`Books           : ${report.bookCount}`);
  console.log(`Chapters        : ${report.chapterCount}`);
  console.log(`Verses          : ${report.verseCount}`);
  if (report.sample) {
    console.log(`Sample (${report.sample.reference}): ${report.sample.text}`);
  }
  if (report.warnings.length > 0) {
    console.warn('Warnings:');
    for (const w of report.warnings) console.warn(`  - ${w}`);
  }
}

main().catch((err) => {
  console.error('Import failed:', err.message);
  process.exit(1);
});

/**
 * CLI utility to create or promote an Administrator account safely (no hardcoded passwords).
 *
 * Example:
 *   npm run create:admin -- --email admin@yourchurch.org --password "StrongPassword!" --name "Church Admin"
 */
import { getDb } from '../src/db.js';
import { hashPassword, validateEmail, validatePassword } from '../src/auth.js';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--email') out.email = argv[++i];
    else if (argv[i] === '--password') out.password = argv[++i];
    else if (argv[i] === '--name') out.name = argv[++i];
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const emailCheck = validateEmail(args.email);
const pwCheck = validatePassword(args.password);

if (!emailCheck.ok) {
  console.error('Error: Please provide a valid --email address.');
  process.exit(1);
}
if (!pwCheck.ok) {
  console.error(`Error: ${pwCheck.error}`);
  process.exit(1);
}

const db = getDb();
const name = (args.name || 'Church Admin').trim();
const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(emailCheck.email);

if (existing) {
  db.prepare(
    "UPDATE users SET name = ?, password_hash = ?, role = 'admin', updated_at = datetime('now') WHERE id = ?"
  ).run(name, hashPassword(args.password), existing.id);
  console.log(`Updated & promoted ${emailCheck.email} to ADMIN.`);
} else {
  db.prepare(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')"
  ).run(name, emailCheck.email, hashPassword(args.password));
  console.log(`Created ADMIN account: ${emailCheck.email}`);
}

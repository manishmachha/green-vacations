/**
 * Creates a Super Admin, or resets the password of an existing account and makes it one.
 *
 *   npm run admin:create                 (asks for email and password; nothing is echoed or logged)
 *   echo "$PASSWORD" | npm run admin:create -- owner@example.com
 *
 * Needs the same DB_* settings as the server. No password is ever stored outside the database.
 */
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { Role } from '../core/constants/access';
import { BCRYPT_ROUNDS } from '../core/constants/catalog';
import { emailSchema, passwordSchema } from '../modules/auth/auth.validator';
import { closePool, db, queryOne } from '../database/connection';
import { runMigrations } from '../database/migrate';
import { seedRolesAndPermissions } from '../database/seeds/reference.seed';

let muted = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});

function ask(question: string, hidden = false): Promise<string> {
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    process.stdout.write(question);
    muted = hidden;
    reader.question('', (answer) => {
      muted = false;
      if (hidden) process.stdout.write('\n');
      reader.close();
      resolve(answer);
    });
  });
}

async function readPiped(): Promise<string> {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  return text.split(/\r?\n/)[0] ?? '';
}

async function main(): Promise<void> {
  if (!env.database) throw new Error('No database configured. Set DB_HOST, DB_NAME, DB_USER and DB_PASSWORD (or DATABASE_URL).');

  const interactive = process.stdin.isTTY;
  const rawEmail = process.argv[2] ?? (interactive ? await ask('Admin email: ') : '');
  const email = emailSchema.parse(rawEmail);

  let password: string;
  if (interactive) {
    password = await ask('New password: ', true);
    if (password !== (await ask('Repeat password: ', true))) throw new Error('The passwords do not match.');
  } else {
    password = await readPiped();
  }
  passwordSchema.parse(password);

  await runMigrations();
  await seedRolesAndPermissions();
  const role = await queryOne<{ id: number }>(db, 'SELECT id FROM roles WHERE code = ?', [Role.SUPER_ADMIN]);
  const existing = await queryOne<{ id: number }>(db, 'SELECT id FROM users WHERE email = ?', [email]);
  await db.execute(
    `INSERT INTO users (role_id, email, password_hash, first_name, last_name) VALUES (?, ?, ?, 'Site', 'Admin')
     ON DUPLICATE KEY UPDATE role_id = VALUES(role_id), password_hash = VALUES(password_hash), is_active = 1`,
    [role!.id, email, await bcrypt.hash(password, BCRYPT_ROUNDS)],
  );
  console.log(existing ? `Password reset and Super Admin access restored for ${email}.` : `Super Admin ${email} created.`);
}

main()
  .catch((error: Error & { issues?: { message: string }[] }) => {
    console.error(error.issues?.map((issue) => issue.message).join(' ') ?? error.message);
    process.exitCode = 1;
  })
  .finally(() => closePool());

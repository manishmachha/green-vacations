import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../config/env';
import { logger } from '../core/utils/logger';

/**
 * Applies pending `.sql` files from ./migrations in filename order.
 * Applied versions are recorded in `schema_migrations`, so this is safe to run
 * on every application start (the hosting platform gives us no shell).
 */
export async function runMigrations(): Promise<void> {
  if (!env.database) {
    return;
  }
  // A dedicated connection: migrations need multi-statement support, which
  // the shared pool deliberately keeps disabled.
  const connection = await mysql.createConnection({
    ...env.database,
    multipleStatements: true,
    charset: 'utf8mb4',
  });
  try {
    await connection.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(100) NOT NULL PRIMARY KEY,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
    const [appliedRows] = await connection.query('SELECT version FROM schema_migrations');
    const applied = new Set((appliedRows as { version: string }[]).map((row) => row.version));

    const directory = path.join(__dirname, 'migrations');
    const files = readdirSync(directory).filter((file) => file.endsWith('.sql')).sort();
    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }
      logger.info(`Applying migration ${file}`);
      await connection.query(readFileSync(path.join(directory, file), 'utf8'));
      await connection.query('INSERT INTO schema_migrations (version) VALUES (?)', [file]);
    }
  } finally {
    await connection.end();
  }
}

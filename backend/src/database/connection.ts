import mysql, { Pool, PoolConnection, ResultSetHeader } from 'mysql2/promise';
import { env } from '../config/env';
import {
  AppException,
  DatabaseConnectionException,
  DatabaseConstraintException,
  DatabaseException,
  TransactionFailedException,
} from '../core/exceptions';
import { logger } from '../core/utils/logger';

/**
 * Anything that can run SQL: the shared pool or a single transaction.
 * Repositories accept an Executor so they can join a service-level transaction.
 */
export interface Executor {
  query<T = Record<string, any>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<ResultSetHeader>;
}

const CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR',
  'ER_CON_COUNT_ERROR',
  'ER_BAD_DB_ERROR',
]);

let pool: Pool | null = null;

export function getPool(): Pool {
  if (pool) {
    return pool;
  }
  if (!env.database) {
    throw new DatabaseConnectionException('Database is not configured.');
  }
  pool = mysql.createPool({
    ...env.database,
    waitForConnections: true,
    connectionLimit: 8,
    connectTimeout: 8000,
    enableKeepAlive: true,
    charset: 'utf8mb4',
    timezone: 'Z',
    decimalNumbers: true,
    dateStrings: ['DATE'],
    // TINYINT(1) columns are booleans in this schema.
    typeCast(field, next) {
      if (field.type === 'TINY' && field.length === 1) {
        const value = field.string();
        return value === null ? null : value === '1';
      }
      return next();
    },
  });
  return pool;
}

/** snake_case -> camelCase for the top-level keys of a row. */
function camelizeRow<T>(row: Record<string, unknown>): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    result[key.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase())] = value;
  }
  return result as T;
}

/** Translates driver errors into application exceptions. */
function translateError(error: unknown): never {
  if (error instanceof AppException) {
    throw error;
  }
  const code = (error as { code?: string })?.code;
  if (code && CONNECTION_ERROR_CODES.has(code)) {
    logger.error('Database connection failure', { code });
    throw new DatabaseConnectionException(error);
  }
  if (code === 'ER_DUP_ENTRY') {
    throw new DatabaseConstraintException('A record with the same unique value already exists.', error);
  }
  if (code === 'ER_ROW_IS_REFERENCED_2') {
    throw new DatabaseConstraintException('This record is still referenced by other data and cannot be removed.', error);
  }
  if (code === 'ER_NO_REFERENCED_ROW_2') {
    throw new DatabaseConstraintException('A referenced record does not exist.', error);
  }
  logger.error('Database query failed', { code, message: (error as Error)?.message });
  throw new DatabaseException(error);
}

function createExecutor(target: Pick<Pool | PoolConnection, 'query'>): Executor {
  return {
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      try {
        const [rows] = await target.query(sql, params);
        return (rows as Record<string, unknown>[]).map((row) => camelizeRow<T>(row));
      } catch (error) {
        return translateError(error);
      }
    },
    async execute(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
      try {
        const [result] = await target.query(sql, params);
        return result as ResultSetHeader;
      } catch (error) {
        return translateError(error);
      }
    },
  };
}

/** Lazily bound to the pool so the app can boot without a database. */
export const db: Executor = {
  query: (sql, params) => createExecutor(getPool()).query(sql, params),
  execute: (sql, params) => createExecutor(getPool()).execute(sql, params),
};

/** First row of a query, or null. */
export async function queryOne<T>(executor: Executor, sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await executor.query<T>(sql, params);
  return rows[0] ?? null;
}

/** Runs `work` in a transaction; rolls back and rethrows on failure. */
export async function withTransaction<T>(work: (tx: Executor) => Promise<T>): Promise<T> {
  let connection: PoolConnection;
  try {
    connection = await getPool().getConnection();
  } catch (error) {
    return translateError(error);
  }
  try {
    await connection.beginTransaction();
    const result = await work(createExecutor(connection));
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback().catch(() => undefined);
    if (error instanceof AppException) {
      throw error;
    }
    throw new TransactionFailedException(error);
  } finally {
    connection.release();
  }
}

export async function pingDatabase(): Promise<{ ok: boolean; version?: string; error?: string }> {
  try {
    const rows = await db.query<{ version: string }>('SELECT VERSION() AS version');
    return { ok: true, version: rows[0]?.version };
  } catch (error) {
    return { ok: false, error: (error as AppException).errorCode ?? 'UNKNOWN' };
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

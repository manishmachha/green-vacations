/**
 * Builds the `SET a = ?, b = ?` part of an UPDATE from the fields that were
 * actually provided (undefined values are skipped, null clears a column).
 */
export function buildUpdateSet(fields: Record<string, unknown>): { clause: string; values: unknown[] } | null {
  const entries = Object.entries(fields).filter(([, value]) => value !== undefined);
  if (entries.length === 0) {
    return null;
  }
  return {
    clause: entries.map(([column]) => `${column} = ?`).join(', '),
    values: entries.map(([, value]) => value),
  };
}

/** JSON columns must be written as strings. */
export function toJson(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return JSON.stringify(value);
}

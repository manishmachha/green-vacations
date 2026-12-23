/**
 * Minimal levelled logger. Writes single-line entries to stdout/stderr so the
 * hosting platform can collect them. Never pass passwords, tokens or other
 * sensitive values to these functions.
 */
type LogLevel = 'ERROR' | 'WARN' | 'INFO' | 'DEBUG';

const isProduction = process.env['NODE_ENV'] === 'production';

function write(level: LogLevel, message: string, context?: Record<string, unknown>): void {
  if (level === 'DEBUG' && isProduction) {
    return;
  }
  const entry = `${new Date().toISOString()} ${level} ${message}${
    context ? ` ${JSON.stringify(context)}` : ''
  }`;
  if (level === 'ERROR') {
    console.error(entry);
  } else {
    console.log(entry);
  }
}

export const logger = {
  error: (message: string, context?: Record<string, unknown>) => write('ERROR', message, context),
  warn: (message: string, context?: Record<string, unknown>) => write('WARN', message, context),
  info: (message: string, context?: Record<string, unknown>) => write('INFO', message, context),
  debug: (message: string, context?: Record<string, unknown>) => write('DEBUG', message, context),
};

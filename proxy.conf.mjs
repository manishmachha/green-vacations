// Forwards /api from the Angular dev server to the backend, on whatever port .env gives it.
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

let port = 3000;
try {
  port = parseEnv(readFileSync(new URL('.env', import.meta.url), 'utf8')).PORT || port;
} catch {
  // No .env file: the backend is on its default port.
}

export default { '/api': { target: `http://localhost:${port}`, secure: false } };

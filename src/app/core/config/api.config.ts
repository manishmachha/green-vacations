/**
 * The API is served by the same origin as the app (Express serves both in production,
 * and the dev server proxies /api), so a relative base keeps the code environment-free.
 */
export const API_BASE_URL = '/api/v1';

/** localStorage key holding the bearer token. */
export const AUTH_TOKEN_KEY = 'greenvacations.token';

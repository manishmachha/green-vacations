import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../constants/catalog';

export interface PageRequest {
  page: number;
  pageSize: number;
  offset: number;
}

/** Normalises page/pageSize into safe values and a SQL offset. */
export function toPageRequest(page?: number, pageSize?: number): PageRequest {
  const safePage = Math.max(1, Math.floor(page || 1));
  const safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize || DEFAULT_PAGE_SIZE)));
  return { page: safePage, pageSize: safeSize, offset: (safePage - 1) * safeSize };
}

/** Escapes % and _ so user text is matched literally inside a LIKE pattern. */
export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

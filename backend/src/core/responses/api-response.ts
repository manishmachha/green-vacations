import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

export interface PagedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

/** Standard success envelope used by every endpoint. */
export function sendSuccess<T>(res: Response, data: T, message = 'Request completed successfully.', status = 200): void {
  res.status(status).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
}

export function sendCreated<T>(res: Response, data: T, message = 'Resource created successfully.'): void {
  sendSuccess(res, data, message, 201);
}

export function buildPagedResult<T>(items: T[], page: number, pageSize: number, totalRecords: number): PagedResult<T> {
  return {
    items,
    pagination: { page, pageSize, totalRecords, totalPages: Math.max(1, Math.ceil(totalRecords / pageSize)) },
  };
}

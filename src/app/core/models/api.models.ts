/** Envelope every backend endpoint answers with. */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface Pagination {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

export interface Paged<T> {
  items: T[];
  pagination: Pagination;
}

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

/** Normalised failure raised by the error interceptor for every failed HTTP call. */
export interface ApiError {
  code: string;
  status: number;
  message: string;
  details: FieldError[] | Record<string, unknown> | null;
}

export type PageQuery = { page: number; pageSize: number };

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiResponse } from '../models/api.models';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Thin typed wrapper around HttpClient: prefixes the API base, drops empty query
 * values and unwraps the `{ success, data }` envelope so feature services deal in plain data.
 * Auth headers and error normalisation live in interceptors, not here.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  get<T>(path: string, query?: QueryParams): Observable<T> {
    return this.http.get<ApiResponse<T>>(`${API_BASE_URL}${path}`, { params: this.toParams(query) }).pipe(map((r) => r.data));
  }

  post<T>(path: string, body?: unknown): Observable<T> {
    return this.http.post<ApiResponse<T>>(`${API_BASE_URL}${path}`, body).pipe(map((r) => r.data));
  }

  put<T>(path: string, body?: unknown): Observable<T> {
    return this.http.put<ApiResponse<T>>(`${API_BASE_URL}${path}`, body).pipe(map((r) => r.data));
  }

  patch<T>(path: string, body?: unknown): Observable<T> {
    return this.http.patch<ApiResponse<T>>(`${API_BASE_URL}${path}`, body).pipe(map((r) => r.data));
  }

  delete<T = null>(path: string): Observable<T> {
    return this.http.delete<ApiResponse<T>>(`${API_BASE_URL}${path}`).pipe(map((r) => r.data));
  }

  /** multipart upload; the browser sets the boundary header. */
  upload<T>(path: string, form: FormData): Observable<T> {
    return this.http.post<ApiResponse<T>>(`${API_BASE_URL}${path}`, form).pipe(map((r) => r.data));
  }

  private toParams(query?: QueryParams): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}

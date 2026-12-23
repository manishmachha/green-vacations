/** Field-level problem reported for invalid request data. */
export interface FieldError {
  field: string;
  code: string;
  message: string;
}

export interface AppExceptionOptions {
  errorCode: string;
  statusCode: number;
  message: string;
  details?: unknown;
  cause?: unknown;
}

/**
 * Base class of every error the API raises on purpose.
 * The global error middleware turns it into the standard error response.
 */
export class AppException extends Error {
  readonly errorCode: string;
  readonly statusCode: number;
  readonly details: unknown;

  constructor(options: AppExceptionOptions) {
    super(options.message, { cause: options.cause });
    this.name = new.target.name;
    this.errorCode = options.errorCode;
    this.statusCode = options.statusCode;
    this.details = options.details ?? null;
  }
}

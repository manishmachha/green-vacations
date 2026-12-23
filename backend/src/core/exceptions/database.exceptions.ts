import { AppException } from './app.exception';

export class DatabaseException extends AppException {
  constructor(cause?: unknown) {
    super({ errorCode: 'DATABASE_ERROR', statusCode: 500, message: 'A database error occurred.', cause });
  }
}

export class DatabaseConnectionException extends AppException {
  constructor(cause?: unknown) {
    super({
      errorCode: 'DATABASE_UNAVAILABLE',
      statusCode: 503,
      message: 'The database is currently unavailable. Please try again shortly.',
      cause,
    });
  }
}

export class DatabaseConstraintException extends AppException {
  constructor(message = 'The operation violates a data constraint.', cause?: unknown) {
    super({ errorCode: 'DATABASE_CONSTRAINT', statusCode: 409, message, cause });
  }
}

export class TransactionFailedException extends AppException {
  constructor(cause?: unknown) {
    super({ errorCode: 'TRANSACTION_FAILED', statusCode: 500, message: 'The operation could not be completed.', cause });
  }
}

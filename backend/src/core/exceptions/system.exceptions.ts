import { AppException } from './app.exception';

export class ExternalServiceException extends AppException {
  constructor(service: string, cause?: unknown) {
    super({
      errorCode: 'EXTERNAL_SERVICE_FAILED',
      statusCode: 502,
      message: `The ${service} service is not responding.`,
      cause,
    });
  }
}

export class RateLimitExceededException extends AppException {
  constructor() {
    super({
      errorCode: 'RATE_LIMIT_EXCEEDED',
      statusCode: 429,
      message: 'Too many requests. Please wait a moment and try again.',
    });
  }
}

export class InternalServerException extends AppException {
  constructor(cause?: unknown) {
    super({ errorCode: 'INTERNAL_SERVER_ERROR', statusCode: 500, message: 'Something went wrong on our side.', cause });
  }
}

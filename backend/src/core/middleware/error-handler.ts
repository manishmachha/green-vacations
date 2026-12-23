import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../../config/env';
import {
  AppException,
  FileSizeExceededException,
  FileUploadException,
  InvalidRequestException,
  InternalServerException,
} from '../exceptions';
import { alerts } from '../notifications';
import { logger } from '../utils/logger';

/** Turns non-application errors (body parser, multer) into application exceptions. */
function normalise(error: unknown): AppException {
  if (error instanceof AppException) {
    return error;
  }
  if (error instanceof multer.MulterError) {
    return error.code === 'LIMIT_FILE_SIZE' ? new FileSizeExceededException(env.maxUploadBytes) : new FileUploadException(error.message);
  }
  const httpError = error as { type?: string; status?: number };
  if (httpError?.type === 'entity.parse.failed') {
    return new InvalidRequestException('The request body is not valid JSON.');
  }
  if (httpError?.type === 'entity.too.large') {
    return new InvalidRequestException('The request body is too large.');
  }
  return new InternalServerException(error);
}

/** Catches every unhandled route so unknown API paths return a JSON 404. */
export function apiNotFound(req: Request, res: Response): void {
  res.locals['errorCode'] = 'ROUTE_NOT_FOUND';
  res.status(404).json(buildErrorBody('ROUTE_NOT_FOUND', 404, `Route ${req.method} ${req.originalUrl} does not exist.`, null, req));
}

function buildErrorBody(code: string, status: number, message: string, details: unknown, req: Request) {
  return {
    success: false,
    error: { code, status, message, details },
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
  };
}

/** Global Express error middleware: the single place errors become responses. */
export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction): void {
  const exception = normalise(error);
  // Picked up by the request logger so monitoring can show why a request failed.
  res.locals['errorCode'] = exception.errorCode;
  res.locals['errorMessage'] = exception.statusCode >= 500 && exception.cause instanceof Error ? exception.cause.message : exception.message;
  if (exception.statusCode >= 500) {
    // Internal details (and the original cause) go to the log, never to the client.
    logger.error(`${req.method} ${req.originalUrl} failed: ${exception.message}`, {
      code: exception.errorCode,
      cause: exception.cause instanceof Error ? exception.cause.message : undefined,
      stack: env.isProduction ? undefined : (exception.cause as Error | undefined)?.stack,
    });
    // A failing mail server must not raise an alert about itself (the alert could not be delivered anyway).
    if (exception.errorCode !== 'EXTERNAL_SERVICE_FAILED') {
      const cause = exception.cause instanceof Error ? exception.cause : undefined;
      alerts.serverError({
        method: req.method, path: req.originalUrl.split('?')[0], status: exception.statusCode, code: exception.errorCode, message: exception.message,
        cause: cause?.message, stack: cause?.stack, userId: req.user?.id, ip: req.ip,
      });
    }
  }
  res
    .status(exception.statusCode)
    .json(buildErrorBody(exception.errorCode, exception.statusCode, exception.message, exception.details, req));
}

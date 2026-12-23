import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodType } from 'zod';
import { FieldError, ValidationException } from '../exceptions';

interface RequestSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

function toFieldErrors(error: ZodError, prefix: string): FieldError[] {
  return error.issues.map((issue) => ({
    field: [...issue.path].map(String).join('.') || prefix,
    code: issue.code.toUpperCase(),
    message: issue.message,
  }));
}

/**
 * Validates body, query and params against zod schemas. Parsed (and coerced)
 * values replace the originals so handlers receive trusted, typed data.
 */
export function validate(schemas: RequestSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors: FieldError[] = [];
    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        // Express 5 exposes `query` as a getter, so define the parsed value explicitly.
        Object.defineProperty(req, part, { value: result.data, writable: true, configurable: true });
      } else {
        errors.push(...toFieldErrors(result.error, part));
      }
    }
    if (errors.length > 0) {
      throw new ValidationException(errors);
    }
    next();
  };
}

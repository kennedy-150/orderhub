import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from '../lib/AppError';

type Source = 'body' | 'query' | 'params';

export function formatIssues(issues: z.core.$ZodIssue[]) {
  return issues.map((i) => ({ path: i.path.map(String).join('.'), message: i.message }));
}

/**
 * Validates req[source] against a Zod schema and replaces it with the parsed
 * (trimmed, coerced, stripped) value. Unknown keys are removed.
 */
export function validate(schema: z.ZodType, source: Source = 'body'): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      next(AppError.badRequest('Request validation failed', formatIssues(result.error.issues), 'VALIDATION_ERROR'));
      return;
    }
    if (source === 'body') {
      req.body = result.data;
    } else {
      // Express 5 exposes req.query/req.params as getters, so redefine them.
      Object.defineProperty(req, source, { value: result.data, writable: true, configurable: true, enumerable: true });
    }
    next();
  };
}

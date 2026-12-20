import { ApiError } from '../utils/ApiError.js';

/**
 * Express middleware factory that validates request data with a Zod schema.
 * Express 5 note: req.query is read-only, so validated query/params are stored
 * on req.validatedQuery / req.validatedParams rather than mutating req.query.
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));

    return next(ApiError.badRequest('Validation failed.', errors));
  }

  if (source === 'body') {
    req.body = result.data;
  } else if (source === 'query') {
    req.validatedQuery = result.data;
  } else if (source === 'params') {
    req.validatedParams = result.data;
  }

  return next();
};

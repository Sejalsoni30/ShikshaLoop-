import { ValidationError } from '../utils/appError.js';

function formatZodIssues(issues, location) {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : location,
    path: issue.path.join('.'),
    location,
    code: issue.code,
    message: issue.message
  }));
}

/**
 * Validates Express requests against Zod schemas and returns structured
 * 400 Bad Request JSON errors with field-level diagnostics on failure.
 *
 * Accepts either a Zod schema directly (validated against req.body) or
 * a `{ body, query, params }` map.
 */
export function validate(schemaOrMap = {}) {
  const isDirectZodSchema =
    schemaOrMap && typeof schemaOrMap.safeParse === 'function';
  const schemas = isDirectZodSchema ? { body: schemaOrMap } : schemaOrMap;

  return (req, _res, next) => {
    try {
      const fieldErrors = [];

      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          fieldErrors.push(...formatZodIssues(result.error.issues, 'body'));
        } else {
          req.body = result.data;
        }
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          fieldErrors.push(...formatZodIssues(result.error.issues, 'query'));
        } else {
          req.validatedQuery = result.data;
        }
      }

      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          fieldErrors.push(...formatZodIssues(result.error.issues, 'params'));
        } else {
          req.params = result.data;
        }
      }

      if (fieldErrors.length > 0) {
        return next(new ValidationError('Request validation failed', fieldErrors));
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export function validateBody(schema) {
  return validate({ body: schema });
}

export function validateQuery(schema) {
  return validate({ query: schema });
}

export function validateParams(schema) {
  return validate({ params: schema });
}

export default validate;

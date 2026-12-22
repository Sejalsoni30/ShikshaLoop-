import env from '../config/env.js';
import logger from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      details: []
    }
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'An unexpected error occurred';
  const details = err.details || [];
  const fieldErrors = err.fieldErrors || (code === 'VALIDATION_ERROR' ? details : undefined);

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      method: req.method,
      path: req.originalUrl,
      error: err.message,
      stack: env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message:
        statusCode >= 500 && env.NODE_ENV === 'production'
          ? 'An internal server error occurred'
          : message,
      ...(fieldErrors !== undefined ? { fieldErrors } : {}),
      details
    }
  });
}

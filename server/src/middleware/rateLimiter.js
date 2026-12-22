import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

export function makeRateLimitResponse(message) {
  return {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message,
      details: []
    }
  };
}

/**
 * Identifies Gemini AI endpoints across both '/' and '/api/v1' Express mounts
 * so they are governed exclusively by the stricter AI rate limiter.
 */
export function isAiRoute(req) {
  const path = req.path || '';
  return (
    path === '/ai' ||
    path.startsWith('/ai/') ||
    path === '/api/v1/ai' ||
    path.startsWith('/api/v1/ai/')
  );
}

export function createGlobalRateLimiter(options = {}) {
  const {
    windowMs = env.RATE_LIMIT_WINDOW_MS,
    max = env.RATE_LIMIT_MAX_REQUESTS,
    enableInTest = false
  } = options;

  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => isAiRoute(req) || (env.NODE_ENV === 'test' && !enableInTest),
    message: makeRateLimitResponse('Too many requests. Please try again in 15 minutes.')
  });
}

export function createAiRateLimiter(options = {}) {
  const {
    windowMs = env.AI_RATE_LIMIT_WINDOW_MS,
    max = env.AI_RATE_LIMIT_MAX,
    enableInTest = false
  } = options;

  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test' && !enableInTest,
    keyGenerator: (req) => req.user?.userId || req.user?.uid || req.ip,
    message: makeRateLimitResponse(
      'Gemini AI request limit reached. Please wait before sending another AI request.'
    )
  });
}

export const globalRateLimiter = createGlobalRateLimiter();
export const aiRateLimiter = createAiRateLimiter();

import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

const skipInTest = () => env.NODE_ENV === 'test';

function makeRateLimitResponse(message) {
  return {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message,
      details: []
    }
  };
}

export const globalRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: makeRateLimitResponse('Too many requests. Please try again in a few minutes.')
});

export const authRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: makeRateLimitResponse('Too many authentication attempts. Please wait before retrying.')
});

export const aiRateLimiter = rateLimit({
  windowMs: env.AI_RATE_LIMIT_WINDOW_MS,
  max: env.AI_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  keyGenerator: (req) => req.user?.userId || req.ip,
  message: makeRateLimitResponse('AI Tutor request limit reached. Please wait a minute before asking again.')
});

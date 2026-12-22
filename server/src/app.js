import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { parseAllowedOrigins } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import {
  createAiRateLimiter,
  createGlobalRateLimiter
} from './middleware/rateLimiter.js';
import { sanitizeRequest } from './middleware/sanitizeMiddleware.js';
import { createApiRouter } from './routes/index.js';

export function createApp(options = {}) {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  const allowedOrigins = parseAllowedOrigins(options.allowedOrigins);
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true
    })
  );

  const enableInTest = Boolean(options.enableRateLimitInTest);
  const globalLimiter = createGlobalRateLimiter({
    enableInTest,
    ...(options.globalRateLimit || {})
  });
  const aiLimiter = createAiRateLimiter({
    enableInTest,
    ...(options.aiRateLimit || {})
  });

  app.use(globalLimiter);
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'shikshaloop-api',
      status: 'running',
      health: '/api/v1/health'
    });
  });

  const apiRouter = createApiRouter({ aiRateLimiter: aiLimiter });
  app.use('/api/v1', apiRouter);
  app.use('/', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;

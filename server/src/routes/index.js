import { Router } from 'express';
import { createAiRouter } from './aiRoutes.js';
import authRoutes from './authRoutes.js';
import healthRoutes from './healthRoutes.js';

export function createApiRouter({ aiRateLimiter } = {}) {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', authRoutes);
  router.use('/ai', createAiRouter({ aiRateLimiter }));

  return router;
}

export default createApiRouter();

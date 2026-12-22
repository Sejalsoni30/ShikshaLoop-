import { Router } from 'express';
import { createAiRouter } from './aiRoutes.js';
import authRoutes from './authRoutes.js';
import healthRoutes from './healthRoutes.js';
import mistakeRoutes from './mistakeRoutes.js';
import { createQuestionRouter } from './questionRoutes.js';

export function createApiRouter({ aiRateLimiter } = {}) {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', authRoutes);
  router.use('/ai', createAiRouter({ aiRateLimiter }));
  router.use('/questions', createQuestionRouter({ aiRateLimiter }));
  router.use('/mistakes', mistakeRoutes);

  return router;
}

export default createApiRouter();

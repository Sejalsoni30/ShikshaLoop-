import { Router } from 'express';
import * as questionController from '../controllers/questionController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { aiRateLimiter as defaultAiRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { questionSubmissionBodySchema } from '../validators/aiValidators.js';

export function createQuestionRouter({ aiRateLimiter = defaultAiRateLimiter } = {}) {
  const router = Router();

  router.use(authenticate, aiRateLimiter);

  router.post(
    '/submit',
    validateBody(questionSubmissionBodySchema),
    questionController.submitQuestion
  );

  return router;
}

export default createQuestionRouter();

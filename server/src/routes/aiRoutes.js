import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  evaluateAttemptSchema,
  generateQuestionsSchema,
  tutorReplySchema
} from '../validators/aiValidators.js';

const router = Router();

router.use(authenticate, aiRateLimiter);

router.post(
  '/generate-questions',
  validate(generateQuestionsSchema),
  aiController.generateQuizQuestions
);
router.post('/evaluate-attempt', validate(evaluateAttemptSchema), aiController.evaluateAttempt);
router.post('/tutor/reply', validate(tutorReplySchema), aiController.tutorReply);

export default router;

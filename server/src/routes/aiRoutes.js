import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import * as questionController from '../controllers/questionController.js';
import { aiRateLimiter as defaultAiRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { UnauthorizedError } from '../utils/appError.js';
import { verifyFirebaseIdToken } from '../utils/firebaseTokenVerifier.js';
import {
  evaluateAttemptSchema,
  generateQuestionsSchema,
  questionSubmissionSchema,
  tutorReplySchema
} from '../validators/aiValidators.js';

/**
 * Populates req.user when a valid Firebase ID token is present so aiRateLimiter
 * keys by userId, while allowing aiRateLimiter to also rate-limit unauthenticated IP floods.
 */
async function tryAttachUser(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next();
  }

  try {
    const idToken = header.slice(7).trim();
    const verified = await verifyFirebaseIdToken(idToken);
    req.user = {
      uid: verified.uid,
      userId: verified.uid,
      email: verified.email,
      provider: verified.provider
    };
  } catch (err) {
    req.authError =
      err instanceof UnauthorizedError ? err : new UnauthorizedError('Invalid or expired Firebase ID token');
  }
  return next();
}

function requireAuthenticatedUser(req, _res, next) {
  if (req.user) {
    return next();
  }
  return next(req.authError || new UnauthorizedError('Missing or malformed authorization header'));
}

export function createAiRouter({ aiRateLimiter = defaultAiRateLimiter } = {}) {
  const router = Router();

  router.use(tryAttachUser, aiRateLimiter, requireAuthenticatedUser);

  router.post(
    '/generate-questions',
    validate(generateQuestionsSchema),
    aiController.generateQuizQuestions
  );
  router.post(
    '/submit-question',
    validate(questionSubmissionSchema),
    questionController.submitQuestion
  );
  router.post('/evaluate-attempt', validate(evaluateAttemptSchema), aiController.evaluateAttempt);
  router.post('/tutor/reply', validate(tutorReplySchema), aiController.tutorReply);

  return router;
}

export default createAiRouter();

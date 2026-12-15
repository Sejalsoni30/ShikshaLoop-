import { Router } from 'express';
import env from '../config/env.js';
import { getAiStatus } from '../config/gemini.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/session', authenticate, (req, res) => {
  res.json({
    success: true,
    data: {
      uid: req.user.uid,
      email: req.user.email,
      provider: req.user.provider,
      firebaseProjectId: env.FIREBASE_PROJECT_ID,
      aiStatus: getAiStatus()
    }
  });
});

export default router;

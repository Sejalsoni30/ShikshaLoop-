import { Router } from 'express';
import env from '../config/env.js';
import { getAiStatus } from '../config/gemini.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'shikshaloop-ai-auth-api',
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      databaseProvider: 'firebase-firestore',
      firebaseProjectId: env.FIREBASE_PROJECT_ID,
      aiStatus: getAiStatus(),
      timestamp: new Date().toISOString()
    }
  });
});

export default router;

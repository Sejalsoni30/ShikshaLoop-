import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { setCustomTokenVerifier } from '../../utils/firebaseTokenVerifier.js';

process.env.AI_DEMO_MODE = 'true';
const app = createApp();

beforeAll(() => {
  setCustomTokenVerifier(async (token) => {
    if (token === 'valid_github_token') {
      return { uid: 'uid_github_123', email: 'arjun@example.com', provider: 'github.com' };
    }
    throw new Error('Bad token');
  });
});

afterAll(() => {
  setCustomTokenVerifier(null);
});

describe('Firebase Token Auth & Stateless AI/Adaptive Express Endpoints', () => {
  it('exposes health status with Firebase Firestore provider and Demo Mode metadata on /api/v1/health and /health', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.databaseProvider).toBe('firebase-firestore');
    expect(res.body.data.aiStatus).toBeDefined();

    const rootHealthRes = await request(app).get('/health');
    expect(rootHealthRes.status).toBe(200);
    expect(rootHealthRes.body.data.databaseProvider).toBe('firebase-firestore');
  });

  it('rejects unauthenticated or invalid Firebase ID tokens with 401', async () => {
    const missingRes = await request(app).get('/api/v1/auth/session');
    expect(missingRes.status).toBe(401);

    const invalidRes = await request(app)
      .get('/api/v1/auth/session')
      .set('Authorization', 'Bearer bad_token');
    expect(invalidRes.status).toBe(401);
  });

  it('verifies Firebase ID token and runs Mistake Memory + Adaptive Evaluation + Socratic Tutor', async () => {
    const sessionRes = await request(app)
      .get('/api/v1/auth/session')
      .set('Authorization', 'Bearer valid_github_token');
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body.data.uid).toBe('uid_github_123');
    expect(sessionRes.body.data.provider).toBe('github.com');

    // Evaluate attempt with an incorrect answer + prior unresolved mistake -> repeated_mistake
    const evalRes = await request(app)
      .post('/api/v1/ai/evaluate-attempt')
      .set('Authorization', 'Bearer valid_github_token')
      .send({
        classLevel: 10,
        subject: 'Mathematics',
        topic: 'Quadratic Equations',
        items: [
          {
            questionId: 'curated_q_01',
            subject: 'Mathematics',
            topic: 'Quadratic Equations',
            conceptTag: 'quadratics-discriminant',
            classLevel: 10,
            difficulty: 'easy',
            type: 'mcq',
            prompt: { en: 'Find discriminant of 2x^2 - 4x + 3 = 0', bn: '' },
            options: [
              { id: 'A', text: { en: '-8', bn: '-8' } },
              { id: 'B', text: { en: '40', bn: '40' } }
            ],
            correctAnswer: { en: 'A', bn: 'A' },
            explanation: { en: 'b^2 - 4ac = -8', bn: '' },
            commonMisconceptions: [
              {
                wrongAnswerPattern: 'B',
                category: 'formula_confusion',
                explanation: { en: 'Added 4ac instead of subtracting.', bn: '4ac যোগ করেছ।' }
              }
            ],
            studentAnswer: 'B',
            timeSpentSec: 25
          }
        ],
        priorMistakesByConcept: {
          'quadratics-discriminant': [
            {
              id: 'm_prev_1',
              improvementStatus: 'unresolved',
              occurredAt: new Date().toISOString()
            }
          ]
        }
      });

    expect(evalRes.status).toBe(200);
    expect(evalRes.body.data.newMistakes.length).toBe(1);
    expect(evalRes.body.data.newMistakes[0].mistakeCategory).toBe('repeated_mistake');
    expect(evalRes.body.data.newMistakes[0].primaryRootCategory).toBe('formula_confusion');
    expect(evalRes.body.data.topicUpdates.length).toBe(1);

    // Ask Socratic AI Tutor with mistake context
    const tutorRes = await request(app)
      .post('/api/v1/ai/tutor/reply')
      .set('Authorization', 'Bearer valid_github_token')
      .send({
        classLevel: 10,
        board: 'WBBSE',
        language: 'en',
        intent: 'explain_wrong',
        message: 'Why did I get this wrong?',
        focusMistake: evalRes.body.data.newMistakes[0],
        injectedMistakes: evalRes.body.data.newMistakes
      });

    expect(tutorRes.status).toBe(200);
    expect(tutorRes.body.data.reply.role).toBe('tutor');
    expect(tutorRes.body.aiMetadata.isDemoMode).toBe(true);
  });
});

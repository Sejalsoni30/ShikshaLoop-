import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { ALL_MISTAKE_CATEGORIES } from '../../constants/mistakes.js';
import { setCustomTokenVerifier } from '../../utils/firebaseTokenVerifier.js';

process.env.AI_DEMO_MODE = 'true';
const app = createApp();

beforeAll(() => {
  setCustomTokenVerifier(async (token) => {
    if (token === 'valid_test_token') {
      return { uid: 'uid_student_1', email: 'student@example.com', provider: 'password' };
    }
    throw new Error('Bad token');
  });
});

afterAll(() => {
  setCustomTokenVerifier(null);
});

function validQuestionPayload(overrides = {}) {
  return {
    questionId: 'curated_q_01',
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    conceptTag: 'quadratics-discriminant',
    classLevel: 10,
    difficulty: 'easy',
    type: 'mcq',
    prompt: {
      en: 'What is the discriminant of 2x^2 - 4x + 3 = 0?',
      bn: '2x^2 - 4x + 3 = 0 সমীকরণের নিরূপক কত?'
    },
    options: [
      { id: 'A', text: { en: '-8', bn: '-8' } },
      { id: 'B', text: { en: '40', bn: '40' } }
    ],
    correctAnswer: { en: 'A', bn: 'A' },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'B',
        category: 'formula_confusion',
        explanation: { en: 'Added 4ac instead of subtracting.', bn: '4ac যোগ করেছ।' }
      }
    ],
    studentAnswer: 'B',
    timeSpentSec: 18,
    ...overrides
  };
}

describe('Zod Request Validation Middleware (validate.js)', () => {
  describe('Question Submission (POST /api/v1/questions/submit)', () => {
    it('accepts valid MCQ question submission and returns evaluation + diagnosed mistake', async () => {
      const res = await request(app)
        .post('/api/v1/questions/submit')
        .set('Authorization', 'Bearer valid_test_token')
        .send(validQuestionPayload());

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isCorrect).toBe(false);
      expect(res.body.data.mistake.mistakeCategory).toBe('formula_confusion');
    });

    it('accepts valid short_answer question submission with empty options', async () => {
      const res = await request(app)
        .post('/api/v1/questions/submit')
        .set('Authorization', 'Bearer valid_test_token')
        .send(
          validQuestionPayload({
            type: 'short_answer',
            options: [],
            correctAnswer: { en: '12.5 V', bn: '12.5 V' },
            studentAnswer: '12.5'
          })
        );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isCorrect).toBe(true);
      expect(res.body.data.mistake).toBeNull();
    });

    it('rejects missing required fields, wrong types, invalid enums, and MCQ with <2 options with 400 JSON fieldErrors', async () => {
      const res = await request(app)
        .post('/api/v1/questions/submit')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          questionId: '',
          subject: 'Mathematics',
          topic: 'Quadratic Equations',
          conceptTag: 'quadratics-discriminant',
          classLevel: '10',
          difficulty: 'impossible',
          type: 'mcq',
          prompt: { en: '' },
          options: [{ id: 'A', text: { en: '-8' } }],
          correctAnswer: { en: 'A' },
          commonMisconceptions: [{ wrongAnswerPattern: 'B', category: 'not_an_enum' }]
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.fieldErrors)).toBe(true);

      const fields = res.body.error.fieldErrors.map((e) => e.field);
      expect(fields).toContain('questionId');
      expect(fields).toContain('classLevel');
      expect(fields).toContain('difficulty');
      expect(fields).toContain('prompt.en');
      expect(fields).toContain('studentAnswer');
      expect(fields).toContain('commonMisconceptions.0.category');

      // MCQ with fewer than 2 options is rejected via superRefine
      const mcqRes = await request(app)
        .post('/api/v1/questions/submit')
        .set('Authorization', 'Bearer valid_test_token')
        .send(validQuestionPayload({ options: [{ id: 'A', text: { en: '-8' } }] }));
      expect(mcqRes.status).toBe(400);
      expect(mcqRes.body.error.fieldErrors.map((e) => e.field)).toContain('options');
    });
  });

  describe('Quiz Evaluation (POST /api/v1/ai/evaluate-attempt)', () => {
    it('accepts valid quiz evaluation payload with any of the 5 mistakeCategory enums', async () => {
      const priorEntries = ALL_MISTAKE_CATEGORIES.map((category, idx) => ({
        id: `m_${idx}`,
        mistakeCategory: category,
        improvementStatus: 'unresolved',
        previousMistakesOnConcept: idx,
        occurredAt: new Date().toISOString()
      }));

      const res = await request(app)
        .post('/api/v1/ai/evaluate-attempt')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          classLevel: 10,
          subject: 'Mathematics',
          topic: 'Quadratic Equations',
          items: [validQuestionPayload()],
          priorMistakesByConcept: {
            'quadratics-discriminant': priorEntries
          }
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.newMistakes[0].mistakeCategory).toBe('repeated_mistake');
    });

    it('rejects invalid quiz evaluation types, empty items, and invalid mistake enums with 400 JSON fieldErrors', async () => {
      const res = await request(app)
        .post('/api/v1/ai/evaluate-attempt')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          classLevel: 4,
          subject: '',
          topic: 'Quadratic Equations',
          items: [],
          priorMistakesByConcept: {
            'quadratics-discriminant': [
              {
                mistakeCategory: 'guessing_error',
                improvementStatus: 'done',
                previousMistakesOnConcept: -2
              }
            ]
          }
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');

      const fields = res.body.error.fieldErrors.map((e) => e.field);
      expect(fields).toContain('classLevel');
      expect(fields).toContain('subject');
      expect(fields).toContain('items');
      expect(fields).toContain('priorMistakesByConcept.quadratics-discriminant.0.mistakeCategory');
      expect(fields).toContain('priorMistakesByConcept.quadratics-discriminant.0.improvementStatus');
      expect(fields).toContain(
        'priorMistakesByConcept.quadratics-discriminant.0.previousMistakesOnConcept'
      );
    });
  });

  describe('Mistake Record Updates (PATCH /api/v1/mistakes/:mistakeId)', () => {
    it.each(ALL_MISTAKE_CATEGORIES)(
      'accepts valid mistake record update with enum category "%s"',
      async (category) => {
        const res = await request(app)
          .patch('/api/v1/mistakes/mistake_123')
          .set('Authorization', 'Bearer valid_test_token')
          .send({
            mistakeCategory: category,
            improvementStatus: 'improving',
            classificationConfidence: 0.88,
            previousMistakesOnConcept: 2
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.mistakeId).toBe('mistake_123');
        expect(res.body.data.updates.mistakeCategory).toBe(category);
        expect(res.body.data.updates.improvementStatus).toBe('improving');
      }
    );

    it('rejects empty update body, invalid enums, and wrong types with structured 400 fieldErrors', async () => {
      const emptyRes = await request(app)
        .patch('/api/v1/mistakes/mistake_123')
        .set('Authorization', 'Bearer valid_test_token')
        .send({});
      expect(emptyRes.status).toBe(400);
      expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR');
      expect(emptyRes.body.error.fieldErrors[0].location).toBe('body');

      const badRes = await request(app)
        .patch('/api/v1/mistakes/mistake_123')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          mistakeCategory: 'typo_error',
          primaryRootCategory: 'repeated_mistake',
          improvementStatus: 'completed',
          classificationConfidence: 'high',
          previousMistakesOnConcept: -1,
          misconceptionExplanation: { en: '' }
        });

      expect(badRes.status).toBe(400);
      expect(badRes.body.success).toBe(false);
      expect(badRes.body.error.code).toBe('VALIDATION_ERROR');

      const fields = badRes.body.error.fieldErrors.map((e) => e.field);
      expect(fields).toContain('mistakeCategory');
      expect(fields).toContain('primaryRootCategory');
      expect(fields).toContain('improvementStatus');
      expect(fields).toContain('classificationConfidence');
      expect(fields).toContain('previousMistakesOnConcept');
      expect(fields).toContain('misconceptionExplanation.en');
    });
  });
});

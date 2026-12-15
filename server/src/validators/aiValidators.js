import { z } from 'zod';
import { DIFFICULTY_LEVELS } from '../constants/mistakes.js';
import { SUPPORTED_LANGUAGES } from '../constants/roles.js';

export const generateQuestionsSchema = {
  body: z.object({
    classLevel: z.coerce.number().int().min(5).max(12).default(10),
    subject: z.string().trim().min(1),
    topic: z.string().trim().min(1),
    difficulty: z.enum(DIFFICULTY_LEVELS).default('medium'),
    count: z.coerce.number().int().min(1).max(6).default(3)
  })
};

const mistakeSummaryItem = z.object({
  id: z.string().optional(),
  subject: z.string().optional().default(''),
  topic: z.string().optional().default(''),
  conceptTag: z.string().optional().default(''),
  questionText: z.string().optional().default(''),
  submittedAnswer: z.string().optional().default(''),
  correctAnswer: z.string().optional().default(''),
  mistakeCategory: z.string().optional().default('conceptual_misunderstanding'),
  improvementStatus: z.string().optional().default('unresolved'),
  previousMistakesOnConcept: z.coerce.number().optional().default(0),
  occurredAt: z.string().optional(),
  misconceptionExplanation: z
    .object({ en: z.string().optional(), bn: z.string().optional() })
    .optional()
});

export const evaluateAttemptSchema = {
  body: z.object({
    classLevel: z.coerce.number().int().min(5).max(12),
    subject: z.string().trim().min(1),
    topic: z.string().trim().min(1),
    items: z
      .array(
        z.object({
          questionId: z.string().min(1),
          subject: z.string().min(1),
          topic: z.string().min(1),
          conceptTag: z.string().min(1),
          classLevel: z.coerce.number().int().min(5).max(12).default(10),
          difficulty: z.enum(DIFFICULTY_LEVELS).default('medium'),
          type: z.enum(['mcq', 'short_answer']),
          prompt: z.object({ en: z.string(), bn: z.string().optional().default('') }),
          options: z
            .array(
              z.object({
                id: z.string(),
                text: z.object({ en: z.string(), bn: z.string().optional().default('') })
              })
            )
            .optional()
            .default([]),
          correctAnswer: z.object({ en: z.string(), bn: z.string().optional().default('') }),
          rubric: z.record(z.any()).optional().default({}),
          explanation: z
            .object({ en: z.string().optional().default(''), bn: z.string().optional().default('') })
            .optional()
            .default({}),
          commonMisconceptions: z.array(z.any()).optional().default([]),
          studentAnswer: z.string().max(2000).default(''),
          timeSpentSec: z.coerce.number().min(0).max(7200).optional().default(0)
        })
      )
      .min(1),
    priorMistakesByConcept: z.record(z.array(mistakeSummaryItem)).optional().default({}),
    existingTopicProgress: z.record(z.any()).nullable().optional().default(null)
  })
};

export const tutorReplySchema = {
  body: z.object({
    classLevel: z.coerce.number().int().min(5).max(12).default(10),
    board: z.string().default('WBBSE'),
    language: z.enum(SUPPORTED_LANGUAGES).default('en'),
    intent: z
      .enum(['ask', 'explain_wrong', 'step_by_step', 'simpler_example', 'practice_question'])
      .default('ask'),
    message: z.string().trim().min(1).max(1500),
    history: z
      .array(
        z.object({
          role: z.enum(['student', 'tutor']),
          content: z.string()
        })
      )
      .optional()
      .default([]),
    focusMistake: mistakeSummaryItem.nullable().optional().default(null),
    injectedMistakes: z.array(mistakeSummaryItem).optional().default([])
  })
};

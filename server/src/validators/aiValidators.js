import { z } from 'zod';
import {
  ALL_MISTAKE_CATEGORIES,
  DIFFICULTY_LEVELS,
  IMPROVEMENT_STATUSES,
  ROOT_MISTAKE_CATEGORIES
} from '../constants/mistakes.js';
import { SUPPORTED_LANGUAGES } from '../constants/roles.js';

export const mistakeCategoryEnum = z.enum(ALL_MISTAKE_CATEGORIES);
export const rootMistakeCategoryEnum = z.enum(ROOT_MISTAKE_CATEGORIES);
export const improvementStatusEnum = z.enum(Object.values(IMPROVEMENT_STATUSES));
export const difficultyEnum = z.enum(DIFFICULTY_LEVELS);
export const questionTypeEnum = z.enum(['mcq', 'short_answer']);

const bilingualRequiredSchema = z.object({
  en: z.string().trim().min(1, 'English text is required'),
  bn: z.string().trim().optional().default('')
});

const bilingualOptionalSchema = z.object({
  en: z.string().optional().default(''),
  bn: z.string().optional().default('')
});

const optionItemSchema = z.object({
  id: z.string().trim().min(1, 'Option id is required'),
  text: bilingualRequiredSchema
});

export const misconceptionPatternSchema = z.object({
  wrongAnswerPattern: z.string().trim().min(1, 'wrongAnswerPattern is required'),
  category: mistakeCategoryEnum,
  explanation: bilingualOptionalSchema.optional().default({})
});

export const mistakeSummaryItemSchema = z.object({
  id: z.string().trim().min(1).optional(),
  subject: z.string().trim().optional().default(''),
  topic: z.string().trim().optional().default(''),
  conceptTag: z.string().trim().optional().default(''),
  questionText: z.string().optional().default(''),
  submittedAnswer: z.string().optional().default(''),
  correctAnswer: z.string().optional().default(''),
  mistakeCategory: mistakeCategoryEnum.optional().default('conceptual_misunderstanding'),
  primaryRootCategory: rootMistakeCategoryEnum.optional(),
  improvementStatus: improvementStatusEnum.optional().default('unresolved'),
  previousMistakesOnConcept: z.number().int().min(0).optional().default(0),
  occurredAt: z.string().optional(),
  misconceptionExplanation: bilingualOptionalSchema.optional()
});

const baseQuestionItemFields = {
  questionId: z.string().trim().min(1, 'questionId is required'),
  subject: z.string().trim().min(1, 'subject is required'),
  topic: z.string().trim().min(1, 'topic is required'),
  conceptTag: z.string().trim().min(1, 'conceptTag is required'),
  classLevel: z.number().int().min(5).max(12),
  difficulty: difficultyEnum.default('medium'),
  type: questionTypeEnum,
  prompt: bilingualRequiredSchema,
  options: z.array(optionItemSchema).optional().default([]),
  correctAnswer: bilingualRequiredSchema,
  rubric: z.record(z.any()).optional().default({}),
  explanation: bilingualOptionalSchema.optional().default({}),
  commonMisconceptions: z.array(misconceptionPatternSchema).optional().default([]),
  timeSpentSec: z.number().min(0).max(7200).optional().default(0)
};

function enforceMcqOptions(data, ctx) {
  if (data.type === 'mcq' && (!data.options || data.options.length < 2)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['options'],
      message: 'MCQ questions require at least 2 options'
    });
  }
}

export const questionSubmissionBodySchema = z
  .object({
    ...baseQuestionItemFields,
    studentAnswer: z.string().max(2000),
    priorMistakes: z.array(mistakeSummaryItemSchema).optional().default([])
  })
  .superRefine(enforceMcqOptions);

const quizEvaluationItemSchema = z
  .object({
    ...baseQuestionItemFields,
    studentAnswer: z.string().max(2000).default('')
  })
  .superRefine(enforceMcqOptions);

export const quizEvaluationBodySchema = z.object({
  classLevel: z.number().int().min(5).max(12),
  subject: z.string().trim().min(1, 'subject is required'),
  topic: z.string().trim().min(1, 'topic is required'),
  items: z.array(quizEvaluationItemSchema).min(1, 'At least one question item is required').max(50),
  priorMistakesByConcept: z.record(z.array(mistakeSummaryItemSchema)).optional().default({}),
  existingTopicProgress: z.record(z.any()).nullable().optional().default(null)
});

export const mistakeIdParamsSchema = z.object({
  mistakeId: z.string().trim().min(1, 'mistakeId is required').max(128)
});

export const mistakeRecordUpdateBodySchema = z
  .object({
    mistakeCategory: mistakeCategoryEnum.optional(),
    primaryRootCategory: rootMistakeCategoryEnum.optional(),
    improvementStatus: improvementStatusEnum.optional(),
    classificationConfidence: z.number().min(0).max(1).optional(),
    previousMistakesOnConcept: z.number().int().min(0).optional(),
    misconceptionExplanation: bilingualRequiredSchema.optional(),
    conceptStat: z
      .object({
        conceptTag: z.string().trim().min(1),
        totalAttempts: z.number().int().min(0),
        consecutiveCorrect: z.number().int().min(0),
        recentScores: z.array(z.number().min(0).max(1)),
        distinctSuccessDays: z.array(z.string().trim().min(1))
      })
      .optional()
  })
  .refine(
    (data) =>
      data.mistakeCategory !== undefined ||
      data.primaryRootCategory !== undefined ||
      data.improvementStatus !== undefined ||
      data.classificationConfidence !== undefined ||
      data.previousMistakesOnConcept !== undefined ||
      data.misconceptionExplanation !== undefined ||
      data.conceptStat !== undefined,
    { message: 'At least one mistake update field must be provided' }
  );

export const generateQuestionsSchema = {
  body: z.object({
    classLevel: z.number().int().min(5).max(12).default(10),
    subject: z.string().trim().min(1, 'subject is required'),
    topic: z.string().trim().min(1, 'topic is required'),
    difficulty: difficultyEnum.default('medium'),
    count: z.number().int().min(1).max(6).default(3)
  })
};

export const questionSubmissionSchema = {
  body: questionSubmissionBodySchema
};

export const evaluateAttemptSchema = {
  body: quizEvaluationBodySchema
};

export const mistakeUpdateSchema = {
  params: mistakeIdParamsSchema,
  body: mistakeRecordUpdateBodySchema
};

export const tutorReplySchema = {
  body: z.object({
    classLevel: z.number().int().min(5).max(12).default(10),
    board: z.string().trim().min(1).default('WBBSE'),
    language: z.enum(SUPPORTED_LANGUAGES).default('en'),
    intent: z
      .enum(['ask', 'explain_wrong', 'step_by_step', 'simpler_example', 'practice_question'])
      .default('ask'),
    message: z.string().trim().min(1, 'message is required').max(1500),
    history: z
      .array(
        z.object({
          role: z.enum(['student', 'tutor']),
          content: z.string()
        })
      )
      .optional()
      .default([]),
    focusMistake: mistakeSummaryItemSchema.nullable().optional().default(null),
    injectedMistakes: z.array(mistakeSummaryItemSchema).optional().default([])
  })
};

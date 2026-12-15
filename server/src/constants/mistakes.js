export const MISTAKE_CATEGORIES = Object.freeze({
  CONCEPTUAL_MISUNDERSTANDING: 'conceptual_misunderstanding',
  CALCULATION_ERROR: 'calculation_error',
  FORMULA_CONFUSION: 'formula_confusion',
  MISREAD_QUESTION: 'misread_question',
  REPEATED_MISTAKE: 'repeated_mistake'
});

export const ROOT_MISTAKE_CATEGORIES = Object.freeze([
  MISTAKE_CATEGORIES.CONCEPTUAL_MISUNDERSTANDING,
  MISTAKE_CATEGORIES.CALCULATION_ERROR,
  MISTAKE_CATEGORIES.FORMULA_CONFUSION,
  MISTAKE_CATEGORIES.MISREAD_QUESTION
]);

export const ALL_MISTAKE_CATEGORIES = Object.freeze([
  ...ROOT_MISTAKE_CATEGORIES,
  MISTAKE_CATEGORIES.REPEATED_MISTAKE
]);

export const IMPROVEMENT_STATUSES = Object.freeze({
  UNRESOLVED: 'unresolved',
  IMPROVING: 'improving',
  MASTERED: 'mastered'
});

export const LEARNING_STATUSES = Object.freeze({
  NOT_STARTED: 'not_started',
  NEEDS_REVISION: 'needs_revision',
  IN_PROGRESS: 'in_progress',
  MASTERED: 'mastered'
});

export const DIFFICULTY_LEVELS = Object.freeze(['easy', 'medium', 'hard']);

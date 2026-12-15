import { describe, expect, it } from 'vitest';
import {
  classifyMistakeRuleBased,
  resolveRepeatedCategory
} from '../../services/mistakeMemoryService.js';

describe('Mistake Memory Engine — Rule Classifier & Escalation', () => {
  it('matches known commonMisconceptions with high confidence (0.85)', () => {
    const question = {
      subject: 'Mathematics',
      topic: 'Quadratic Equations',
      type: 'mcq',
      prompt: { en: 'Find discriminant of 2x^2 - 4x + 3 = 0', bn: '' },
      options: [
        { id: 'A', text: { en: '-8', bn: '-8' } },
        { id: 'B', text: { en: '40', bn: '40' } }
      ],
      explanation: { en: 'Use b^2 - 4ac', bn: 'b^2 - 4ac ব্যবহার করো' },
      commonMisconceptions: [
        {
          wrongAnswerPattern: 'B',
          category: 'formula_confusion',
          explanation: {
            en: 'Added 4ac instead of subtracting 4ac.',
            bn: '4ac বিয়োগ করার বদলে যোগ করেছ।'
          }
        }
      ]
    };

    const res = classifyMistakeRuleBased({
      question,
      submittedAnswer: 'B',
      correctAnswer: 'A',
      isDemo: true
    });

    expect(res.rootCategory).toBe('formula_confusion');
    expect(res.confidence).toBe(0.85);
    expect(res.source).toBe('demo_mode');
  });

  it('detects misread_question on negation cues (NOT / except)', () => {
    const res = classifyMistakeRuleBased({
      question: {
        subject: 'Physical Science',
        topic: "Current Electricity & Ohm's Law",
        type: 'mcq',
        prompt: { en: 'Which of the following is NOT equal to 3 ohms?', bn: '' },
        options: [],
        explanation: { en: 'Read NOT carefully.', bn: '' }
      },
      submittedAnswer: 'A',
      correctAnswer: 'B',
      isDemo: false
    });

    expect(res.rootCategory).toBe('misread_question');
    expect(res.confidence).toBeGreaterThanOrEqual(0.75);
    expect(res.source).toBe('rule_fallback');
  });

  it('detects calculation_error on sign flip or power-of-10 slip', () => {
    const signRes = classifyMistakeRuleBased({
      question: {
        subject: 'Mathematics',
        topic: 'Algebra',
        type: 'short_answer',
        prompt: { en: 'Compute -2 * 4', bn: '' },
        explanation: { en: '-8', bn: '' }
      },
      submittedAnswer: '8',
      correctAnswer: '-8',
      isDemo: true
    });
    expect(signRes.rootCategory).toBe('calculation_error');

    const decimalRes = classifyMistakeRuleBased({
      question: {
        subject: 'Physical Science',
        topic: 'Electricity',
        type: 'short_answer',
        prompt: { en: 'Compute V = 1.2 * 2.5', bn: '' },
        explanation: { en: '3 V', bn: '' }
      },
      submittedAnswer: '30',
      correctAnswer: '3',
      isDemo: true
    });
    expect(decimalRes.rootCategory).toBe('calculation_error');
  });

  it('escalates to repeated_mistake when prior unresolved mistake exists while preserving primaryRootCategory', () => {
    const now = new Date();
    const res = resolveRepeatedCategory({
      rootCategory: 'formula_confusion',
      priorMistakes: [
        {
          improvementStatus: 'unresolved',
          occurredAt: new Date(now.getTime() - 2 * 86400000)
        }
      ],
      now
    });

    expect(res.isRepeated).toBe(true);
    expect(res.mistakeCategory).toBe('repeated_mistake');
    expect(res.primaryRootCategory).toBe('formula_confusion');
  });

  it('does not escalate a single mastered old mistake outside threshold', () => {
    const now = new Date();
    const res = resolveRepeatedCategory({
      rootCategory: 'calculation_error',
      priorMistakes: [
        {
          improvementStatus: 'mastered',
          occurredAt: new Date(now.getTime() - 45 * 86400000)
        }
      ],
      now
    });

    expect(res.isRepeated).toBe(false);
    expect(res.mistakeCategory).toBe('calculation_error');
    expect(res.primaryRootCategory).toBe('calculation_error');
  });
});

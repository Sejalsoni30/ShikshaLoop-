import { describe, expect, it } from 'vitest';
import { LEARNING_STATUSES } from '../../constants/mistakes.js';
import {
  computeAdaptiveProgressUpdate,
  computeNextDifficulty,
  computeRecommendationPriority,
  computeTopicRoadmapStatus,
  computeWeightedMasteryScore,
  detectAccuracyDrop
} from '../../services/adaptiveLearningService.js';
import { evaluateConceptImprovementStatus } from '../../services/mistakeMemoryService.js';

describe('Adaptive Learning Engine — Mathematical Rules & Thresholds', () => {
  it('weights recent attempts more heavily than older attempts', () => {
    const improvingSeries = [
      { isCorrect: false, score: 0 },
      { isCorrect: false, score: 0 },
      { isCorrect: true, score: 1 },
      { isCorrect: true, score: 1 }
    ];
    const decliningSeries = [
      { isCorrect: true, score: 1 },
      { isCorrect: true, score: 1 },
      { isCorrect: false, score: 0 },
      { isCorrect: false, score: 0 }
    ];

    const improvingScore = computeWeightedMasteryScore(improvingSeries, 0.8);
    const decliningScore = computeWeightedMasteryScore(decliningSeries, 0.8);

    expect(improvingScore).toBeGreaterThan(50);
    expect(decliningScore).toBeLessThan(50);
    expect(improvingScore).toBeGreaterThan(decliningScore);
  });

  it('detects sudden accuracy drop (>= 15 percentage point drop)', () => {
    const stableAttempts = [
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 1 }
    ];
    expect(detectAccuracyDrop(stableAttempts).triggered).toBe(false);

    const droppedAttempts = [
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 1 },
      { score: 0 },
      { score: 0 },
      { score: 1 }
    ];
    const drop = detectAccuracyDrop(droppedAttempts);
    expect(drop.triggered).toBe(true);
    expect(drop.delta).toBeLessThanOrEqual(-0.15);
  });

  it('dynamically scales difficulty up on streak and down on struggle', () => {
    expect(
      computeNextDifficulty('easy', { consecutiveCorrect: 3, consecutiveIncorrect: 0 })
    ).toBe('medium');

    expect(
      computeNextDifficulty('medium', { consecutiveCorrect: 3, consecutiveIncorrect: 0 })
    ).toBe('hard');

    expect(
      computeNextDifficulty('hard', { consecutiveCorrect: 5, consecutiveIncorrect: 0 })
    ).toBe('hard');

    expect(
      computeNextDifficulty('hard', { consecutiveCorrect: 0, consecutiveIncorrect: 2 })
    ).toBe('medium');

    expect(
      computeNextDifficulty('easy', { consecutiveCorrect: 0, consecutiveIncorrect: 3 })
    ).toBe('easy');
  });

  it('enforces multi-day (>= 2 days) and >= 85% accuracy gate before marking topic mastered', () => {
    // 100% accuracy in a single day should remain IN_PROGRESS, NOT MASTERED
    const singleDayStatus = computeTopicRoadmapStatus({
      totalAttempts: 6,
      weightedMasteryScore: 98,
      recentWindowAccuracy: 1.0,
      distinctDaysCount: 1,
      unresolvedMistakeCount: 0,
      accuracyDropTriggered: false
    });
    expect(singleDayStatus).toBe(LEARNING_STATUSES.IN_PROGRESS);

    // Same performance spread across >= 2 days unlocks MASTERED
    const multiDayStatus = computeTopicRoadmapStatus({
      totalAttempts: 6,
      weightedMasteryScore: 95,
      recentWindowAccuracy: 0.9,
      distinctDaysCount: 2,
      unresolvedMistakeCount: 0,
      accuracyDropTriggered: false
    });
    expect(multiDayStatus).toBe(LEARNING_STATUSES.MASTERED);
  });

  it('marks topic as needs_revision when recurring mistakes or accuracy drop occurs', () => {
    const revStatus = computeTopicRoadmapStatus({
      totalAttempts: 5,
      weightedMasteryScore: 68,
      recentWindowAccuracy: 0.6,
      distinctDaysCount: 2,
      unresolvedMistakeCount: 2,
      accuracyDropTriggered: true
    });
    expect(revStatus).toBe(LEARNING_STATUSES.NEEDS_REVISION);
  });

  it('scores high priority recommendations when weakness, mistakes, and drop combine', () => {
    const res = computeRecommendationPriority({
      weightedMasteryScore: 30,
      unresolvedMistakeCount: 3,
      accuracyDropTriggered: true,
      daysSinceLastAttempt: 8
    });
    expect(res.priority).toBe('high');
    expect(res.priorityScore).toBeGreaterThanOrEqual(80);
  });

  it('evaluates concept lifecycle (unresolved -> improving -> mastered) requiring >=2 distinct days', () => {
    expect(
      evaluateConceptImprovementStatus({
        totalAttempts: 4,
        consecutiveCorrect: 1,
        recentScores: [0, 1, 1, 1],
        distinctSuccessDays: ['2026-12-14']
      })
    ).toBe('improving');

    // 100% accuracy on single day stays improving
    expect(
      evaluateConceptImprovementStatus({
        totalAttempts: 4,
        consecutiveCorrect: 4,
        recentScores: [1, 1, 1, 1],
        distinctSuccessDays: ['2026-12-14']
      })
    ).toBe('improving');

    // >= 85% across >= 2 days transitions to mastered
    expect(
      evaluateConceptImprovementStatus({
        totalAttempts: 4,
        consecutiveCorrect: 2,
        recentScores: [1, 1, 1, 1],
        distinctSuccessDays: ['2026-12-14', '2026-12-15']
      })
    ).toBe('mastered');

    const upd = computeAdaptiveProgressUpdate({
      existingProgress: null,
      subject: 'Mathematics',
      topic: 'Quadratic Equations',
      classLevel: 10,
      evaluatedItems: [{ isCorrect: false, score: 0, difficulty: 'easy', conceptTag: 'quadratics-discriminant' }]
    });
    expect(upd.updatedProgress.totalAttempts).toBe(1);
    expect(upd.updatedProgress.unresolvedMistakeCount).toBe(1);
  });
});

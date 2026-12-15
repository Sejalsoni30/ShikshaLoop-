import adaptiveConfig from '../config/adaptiveConfig.js';
import {
  DIFFICULTY_LEVELS,
  IMPROVEMENT_STATUSES,
  LEARNING_STATUSES
} from '../constants/mistakes.js';
import { toIstDayKey } from '../utils/ownershipScope.js';
import { evaluateConceptImprovementStatus } from './mistakeMemoryService.js';

export function computeWeightedMasteryScore(
  attempts = [],
  decay = adaptiveConfig.mastery.recencyDecayFactor
) {
  if (!attempts || attempts.length === 0) return 0;
  let weightedSum = 0;
  let totalWeight = 0;
  const k = attempts.length;

  for (let i = 0; i < k; i += 1) {
    const score =
      attempts[i].score !== undefined ? Number(attempts[i].score) : attempts[i].isCorrect ? 1 : 0;
    const weight = Math.pow(decay, k - 1 - i);
    weightedSum += weight * score;
    totalWeight += weight;
  }

  return totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;
}

export function detectAccuracyDrop(
  attempts = [],
  dropThreshold = adaptiveConfig.adaptive.accuracyDropDelta
) {
  if (attempts.length < 5) {
    return { triggered: false, delta: 0 };
  }
  const scores = attempts.map((a) =>
    a.score !== undefined ? Number(a.score) : a.isCorrect ? 1 : 0
  );
  const recent = scores.slice(-3);
  const baseline = scores.slice(-8, -3);

  const recentAvg = recent.reduce((acc, v) => acc + v, 0) / recent.length;
  const baselineAvg = baseline.reduce((acc, v) => acc + v, 0) / baseline.length;
  const delta = Number((recentAvg - baselineAvg).toFixed(3));

  return {
    triggered: delta <= dropThreshold,
    delta
  };
}

export function computeNextDifficulty(
  currentDifficulty = 'easy',
  { consecutiveCorrect = 0, consecutiveIncorrect = 0, recent3Accuracy = null }
) {
  const idx = Math.max(0, DIFFICULTY_LEVELS.indexOf(currentDifficulty));

  if (
    consecutiveCorrect >= adaptiveConfig.adaptive.promoteStreak ||
    (recent3Accuracy !== null && recent3Accuracy >= adaptiveConfig.adaptive.promoteRecent3Accuracy)
  ) {
    return DIFFICULTY_LEVELS[Math.min(idx + 1, DIFFICULTY_LEVELS.length - 1)];
  }

  if (
    consecutiveIncorrect >= adaptiveConfig.adaptive.demoteStreak ||
    (recent3Accuracy !== null && recent3Accuracy < adaptiveConfig.adaptive.demoteRecent3Accuracy)
  ) {
    return DIFFICULTY_LEVELS[Math.max(idx - 1, 0)];
  }

  return DIFFICULTY_LEVELS[idx];
}

export function computeTopicRoadmapStatus({
  totalAttempts,
  weightedMasteryScore,
  recentWindowAccuracy,
  distinctDaysCount,
  unresolvedMistakeCount,
  accuracyDropTriggered
}) {
  if (totalAttempts === 0) {
    return LEARNING_STATUSES.NOT_STARTED;
  }

  if (
    (totalAttempts >= 2 && weightedMasteryScore < adaptiveConfig.mastery.revisionWeightedThreshold) ||
    unresolvedMistakeCount >= 2 ||
    accuracyDropTriggered
  ) {
    return LEARNING_STATUSES.NEEDS_REVISION;
  }

  if (
    totalAttempts >= adaptiveConfig.mastery.minTopicAttemptsForMastery &&
    recentWindowAccuracy >= adaptiveConfig.mastery.masteryAccuracyThreshold &&
    weightedMasteryScore >= adaptiveConfig.mastery.minWeightedMasteryForMastery &&
    distinctDaysCount >= adaptiveConfig.mastery.minDistinctDaysForMastery &&
    unresolvedMistakeCount === 0
  ) {
    return LEARNING_STATUSES.MASTERED;
  }

  return LEARNING_STATUSES.IN_PROGRESS;
}

export function computeRecommendationPriority({
  weightedMasteryScore,
  unresolvedMistakeCount,
  accuracyDropTriggered,
  daysSinceLastAttempt = 0
}) {
  const weaknessTerm = (1 - weightedMasteryScore / 100) * 50;
  const mistakeTerm = Math.min(unresolvedMistakeCount * 15, 30);
  const dropTerm = accuracyDropTriggered ? 20 : 0;
  const staleTerm = daysSinceLastAttempt >= adaptiveConfig.adaptive.staleTopicDays ? 10 : 0;

  const priorityScore = Math.min(
    100,
    Math.round(weaknessTerm + mistakeTerm + dropTerm + staleTerm)
  );

  let priority = 'low';
  if (priorityScore >= 65) priority = 'high';
  else if (priorityScore >= 35) priority = 'medium';

  return { priorityScore, priority };
}

/**
 * Pure state-transition evaluator used by the Express API to calculate updated
 * LearningProgress snapshots, concept lifecycle transitions, and recommendations
 * that the client persists to Cloud Firestore.
 */
export function computeAdaptiveProgressUpdate({
  existingProgress,
  subject,
  topic,
  classLevel,
  evaluatedItems = [],
  now = new Date()
}) {
  const dayKey = toIstDayKey(now);
  const prog = existingProgress
    ? structuredClone(existingProgress)
    : {
        subject,
        topic,
        classLevel,
        status: LEARNING_STATUSES.NOT_STARTED,
        weightedMasteryScore: 0,
        rawAccuracy: 0,
        totalAttempts: 0,
        correctAttempts: 0,
        currentDifficulty: 'easy',
        consecutiveCorrect: 0,
        consecutiveIncorrect: 0,
        unresolvedMistakeCount: 0,
        distinctPracticeDays: [],
        recentAttemptHistory: [],
        conceptStats: [],
        lastAttemptAt: null,
        masteredAt: null
      };

  if (!prog.distinctPracticeDays.includes(dayKey)) {
    prog.distinctPracticeDays.push(dayKey);
  }

  const conceptStatusTransitions = [];

  for (const item of evaluatedItems) {
    prog.totalAttempts += 1;
    if (item.isCorrect) {
      prog.correctAttempts += 1;
      prog.consecutiveCorrect += 1;
      prog.consecutiveIncorrect = 0;
    } else {
      prog.consecutiveCorrect = 0;
      prog.consecutiveIncorrect += 1;
    }

    prog.recentAttemptHistory.push({
      isCorrect: item.isCorrect,
      score: item.score,
      difficulty: item.difficulty || 'medium',
      conceptTag: item.conceptTag,
      attemptedAt: now.toISOString(),
      dayKey
    });

    let cStat = prog.conceptStats.find((c) => c.conceptTag === item.conceptTag);
    if (!cStat) {
      cStat = {
        conceptTag: item.conceptTag,
        totalAttempts: 0,
        correctAttempts: 0,
        consecutiveCorrect: 0,
        weightedAccuracy: 0,
        recentScores: [],
        distinctSuccessDays: [],
        activeMistakeCount: 0,
        status: IMPROVEMENT_STATUSES.UNRESOLVED,
        lastAttemptAt: null
      };
      prog.conceptStats.push(cStat);
    }

    cStat.totalAttempts += 1;
    cStat.recentScores = [...(cStat.recentScores || []), item.score].slice(-10);
    if (item.isCorrect) {
      cStat.correctAttempts += 1;
      cStat.consecutiveCorrect += 1;
      if (!cStat.distinctSuccessDays.includes(dayKey)) {
        cStat.distinctSuccessDays.push(dayKey);
      }
    } else {
      cStat.consecutiveCorrect = 0;
      cStat.activeMistakeCount = (cStat.activeMistakeCount || 0) + 1;
    }
    cStat.lastAttemptAt = now.toISOString();

    const nextConceptStatus = item.isCorrect
      ? evaluateConceptImprovementStatus(cStat)
      : IMPROVEMENT_STATUSES.UNRESOLVED;

    if (nextConceptStatus === IMPROVEMENT_STATUSES.MASTERED) {
      cStat.activeMistakeCount = 0;
    }
    cStat.status = nextConceptStatus;
    cStat.weightedAccuracy = computeWeightedMasteryScore(
      cStat.recentScores.map((s) => ({ score: s }))
    );

    conceptStatusTransitions.push({
      conceptTag: item.conceptTag,
      nextStatus: nextConceptStatus
    });
  }

  prog.recentAttemptHistory = prog.recentAttemptHistory.slice(
    -adaptiveConfig.mastery.topicSlidingWindowN
  );

  prog.weightedMasteryScore = computeWeightedMasteryScore(prog.recentAttemptHistory);
  prog.rawAccuracy =
    prog.totalAttempts > 0 ? Math.round((prog.correctAttempts / prog.totalAttempts) * 100) : 0;

  prog.unresolvedMistakeCount = prog.conceptStats.reduce(
    (sum, c) => sum + (c.status === IMPROVEMENT_STATUSES.MASTERED ? 0 : c.activeMistakeCount || 0),
    0
  );

  const recentN = prog.recentAttemptHistory.slice(-adaptiveConfig.mastery.masteryWindowN);
  const recentWindowAccuracy =
    recentN.length > 0
      ? recentN.reduce((acc, a) => acc + (a.isCorrect ? 1 : 0), 0) / recentN.length
      : 0;

  const recent3 = prog.recentAttemptHistory.slice(-3);
  const recent3Accuracy =
    recent3.length === 3
      ? recent3.reduce((acc, a) => acc + (a.isCorrect ? 1 : 0), 0) / 3
      : null;

  const dropCheck = detectAccuracyDrop(prog.recentAttemptHistory);
  const prevDiff = prog.currentDifficulty;
  prog.currentDifficulty = computeNextDifficulty(prevDiff, {
    consecutiveCorrect: prog.consecutiveCorrect,
    consecutiveIncorrect: prog.consecutiveIncorrect,
    recent3Accuracy
  });

  if (prog.currentDifficulty !== prevDiff) {
    prog.consecutiveCorrect = 0;
    prog.consecutiveIncorrect = 0;
  }

  prog.status = computeTopicRoadmapStatus({
    totalAttempts: prog.totalAttempts,
    weightedMasteryScore: prog.weightedMasteryScore,
    recentWindowAccuracy,
    distinctDaysCount: prog.distinctPracticeDays.length,
    unresolvedMistakeCount: prog.unresolvedMistakeCount,
    accuracyDropTriggered: dropCheck.triggered
  });

  if (prog.status === LEARNING_STATUSES.MASTERED && !prog.masteredAt) {
    prog.masteredAt = now.toISOString();
  } else if (prog.status !== LEARNING_STATUSES.MASTERED) {
    prog.masteredAt = null;
  }

  prog.lastAttemptAt = now.toISOString();

  const { priorityScore, priority } = computeRecommendationPriority({
    weightedMasteryScore: prog.weightedMasteryScore,
    unresolvedMistakeCount: prog.unresolvedMistakeCount,
    accuracyDropTriggered: dropCheck.triggered,
    daysSinceLastAttempt: 0
  });

  let recommendation = null;
  if (prog.status === LEARNING_STATUSES.NEEDS_REVISION || dropCheck.triggered) {
    recommendation = {
      type: 'revise_concept',
      priority,
      priorityScore,
      subject,
      topic,
      suggestedDifficulty: 'easy',
      triggerSignal: dropCheck.triggered ? 'accuracy_drop' : 'recurring_mistake',
      reason: {
        en: dropCheck.triggered
          ? `Your recent accuracy in ${topic} dropped. Revise the core lesson and try targeted practice.`
          : `You have ${prog.unresolvedMistakeCount} active mistake(s) in ${topic}. Focused revision will turn them into mastery.`,
        bn: dropCheck.triggered
          ? `${topic} অধ্যায়ে তোমার সাম্প্রতিক নির্ভুলতা কমেছে। মূল পাঠ ঝালিয়ে নিয়ে অনুশীলন করো।`
          : `${topic} অধ্যায়ে তোমার ${prog.unresolvedMistakeCount}টি অমীমাংসিত ভুল রয়েছে। মনোযোগী পুনরাবৃত্তি এগুলো আয়ত্ত করতে সাহায্য করবে।`
      }
    };
  } else if (prog.status === LEARNING_STATUSES.IN_PROGRESS && prog.weightedMasteryScore < 80) {
    recommendation = {
      type: 'practice_weak_topic',
      priority,
      priorityScore: Math.max(priorityScore, 45),
      subject,
      topic,
      suggestedDifficulty: prog.currentDifficulty,
      triggerSignal: 'daily_goal',
      reason: {
        en: `Continue practicing ${topic} (${prog.weightedMasteryScore}% mastery) at ${prog.currentDifficulty} level.`,
        bn: `${topic} অধ্যায়ে (${prog.weightedMasteryScore}% দক্ষতা) ${prog.currentDifficulty} স্তরে অনুশীলন চালিয়ে যাও।`
      }
    };
  }

  return {
    updatedProgress: prog,
    conceptStatusTransitions,
    accuracyDropTriggered: dropCheck.triggered,
    recommendation
  };
}

/**
 * Central configurable thresholds for the Mistake Memory Engine
 * and Adaptive Learning Engine (documented in docs/04-engines-algorithms.md).
 */
function numEnv(key, fallback) {
  const raw = process.env[key];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const adaptiveConfig = Object.freeze({
  mistake: {
    // Prior unresolved mistakes on the same conceptTag that escalate to repeated_mistake
    repeatedIfUnresolvedCount: numEnv('MISTAKE_REPEATED_MIN_UNRESOLVED', 1),
    // Rolling window (days) & total mistake threshold on same conceptTag regardless of status
    repeatedTotalWindowDays: numEnv('MISTAKE_REPEATED_TOTAL_WINDOW_DAYS', 30),
    repeatedTotalCount: numEnv('MISTAKE_REPEATED_TOTAL_COUNT', 2),
    // Minimum AI classifier confidence below which deterministic rule fallback takes over
    minAiConfidence: 0.35,
    // Short-answer grading score threshold (0..1) below which an answer creates a MistakeRecord
    shortAnswerPassScore: 0.60,
    // Maximum linked historical mistake IDs stored per MistakeRecord
    maxLinkedHistory: 10
  },
  mastery: {
    // Exponential recency decay per older attempt: w_i = lambda^(k - 1 - i)
    recencyDecayFactor: numEnv('ADAPTIVE_RECENCY_DECAY', 0.80),
    // Max attempts retained in LearningProgress.recentAttemptHistory
    topicSlidingWindowN: 20,
    // Recent N attempts inspected for mastery accuracy
    masteryWindowN: numEnv('ADAPTIVE_MASTERY_WINDOW_N', 5),
    // Required accuracy over last N attempts (0.85 = 85%)
    masteryAccuracyThreshold: numEnv('ADAPTIVE_MASTERY_ACCURACY', 0.85),
    // Minimum distinct IST calendar days to prevent cramming from falsely marking mastered
    minDistinctDaysForMastery: numEnv('ADAPTIVE_MIN_DISTINCT_DAYS', 2),
    // Minimum total topic attempts required for topic mastery
    minTopicAttemptsForMastery: 5,
    // Minimum concept attempts required for MistakeRecord -> mastered transition
    minConceptAttemptsForMastery: 4,
    // Minimum weighted mastery score (0..100) for topic mastery
    minWeightedMasteryForMastery: 80,
    // Weighted mastery score below which (with >=2 attempts) topic enters needs_revision
    revisionWeightedThreshold: 55
  },
  adaptive: {
    // Drop between last 3 attempts and prior 5 attempts that triggers revision recommendation
    accuracyDropDelta: -0.15,
    // Consecutive correct streak required to promote difficulty (easy -> medium -> hard)
    promoteStreak: numEnv('ADAPTIVE_PROMOTE_STREAK', 3),
    // Consecutive incorrect streak required to demote difficulty (hard -> medium -> easy)
    demoteStreak: numEnv('ADAPTIVE_DEMOTE_STREAK', 2),
    // Recent 3-attempt accuracy thresholds for difficulty transitions
    promoteRecent3Accuracy: 0.85,
    demoteRecent3Accuracy: 0.45,
    // Days after mastery before spaced-repetition check-in is recommended
    spacedRepetitionDays: 14,
    // Days of inactivity before active topic receives staleness priority boost
    staleTopicDays: 7,
    // Personalized practice composition weights (remediation / transfer / spaced repetition)
    practiceMix: {
      remediationRatio: 0.50,
      transferRatio: 0.30,
      spacedRepetitionRatio: 0.20
    }
  }
});

export default adaptiveConfig;

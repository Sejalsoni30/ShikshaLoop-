import { z } from 'zod';
import adaptiveConfig from '../config/adaptiveConfig.js';
import { isDemoMode } from '../config/gemini.js';
import {
  IMPROVEMENT_STATUSES,
  MISTAKE_CATEGORIES,
  ROOT_MISTAKE_CATEGORIES
} from '../constants/mistakes.js';
import {
  computeKeywordOverlap,
  extractFirstNumber,
  normalizeText,
  slugifyConcept
} from '../utils/textSimilarity.js';
import { generateStructuredJson } from './aiProviderService.js';

const aiClassificationSchema = z.object({
  rootCategory: z.enum(ROOT_MISTAKE_CATEGORIES),
  confidence: z.number().min(0).max(1),
  explanationEn: z.string().min(8),
  explanationBn: z.string().min(8)
});

function hasDigitTransposition(a, b) {
  const sa = String(Math.abs(Math.trunc(a)));
  const sb = String(Math.abs(Math.trunc(b)));
  if (sa.length < 2 || sa.length !== sb.length || sa === sb) return false;
  return sa.split('').sort().join('') === sb.split('').sort().join('');
}

export function classifyMistakeRuleBased({
  question,
  submittedAnswer,
  correctAnswer,
  isDemo = isDemoMode()
}) {
  const source = isDemo ? 'demo_mode' : 'rule_fallback';
  const rawSub = String(submittedAnswer || '').trim();
  const rawCor = String(correctAnswer || '').trim();
  const normSub = normalizeText(rawSub);
  const promptEn = String(question?.prompt?.en || '');
  const promptBn = String(question?.prompt?.bn || '');

  if (Array.isArray(question?.commonMisconceptions)) {
    const matched = question.commonMisconceptions.find(
      (m) =>
        normalizeText(m.wrongAnswerPattern) === normSub ||
        (normSub && normSub.includes(normalizeText(m.wrongAnswerPattern)))
    );
    if (matched) {
      const rootCat = ROOT_MISTAKE_CATEGORIES.includes(matched.category)
        ? matched.category
        : MISTAKE_CATEGORIES.CONCEPTUAL_MISUNDERSTANDING;
      return {
        rootCategory: rootCat,
        confidence: 0.85,
        source,
        explanation: {
          en: matched.explanation?.en || question.explanation?.en || 'Review this concept carefully.',
          bn: matched.explanation?.bn || question.explanation?.bn || 'এই ধারণাটি মনোযোগ দিয়ে পুনরায় দেখো।'
        }
      };
    }
  }

  const negationCues = ['not ', 'except', 'incorrect', 'false', 'without', 'সত্য নয়', 'ব্যতীত', 'ভুল'];
  const combinedPrompt = `${promptEn.toLowerCase()} ${promptBn}`;
  if (negationCues.some((cue) => combinedPrompt.includes(cue))) {
    return {
      rootCategory: MISTAKE_CATEGORIES.MISREAD_QUESTION,
      confidence: 0.78,
      source,
      explanation: {
        en: `Watch for qualifying words like "NOT", "except", or "incorrect" in the prompt. ${question?.explanation?.en || ''}`.trim(),
        bn: `প্রশ্নে "নয়", "ব্যতীত" বা "ভুল" জাতীয় শর্তগুলো ভালোভাবে পড়ে উত্তর নির্বাচন করো। ${question?.explanation?.bn || ''}`.trim()
      }
    };
  }

  let resolvedSubNum = extractFirstNumber(rawSub);
  let resolvedCorNum = extractFirstNumber(rawCor);
  if (question?.type === 'mcq' && Array.isArray(question.options)) {
    const subOpt = question.options.find((o) => o.id.toUpperCase() === rawSub.toUpperCase());
    const corOpt = question.options.find((o) => o.id.toUpperCase() === rawCor.toUpperCase());
    if (subOpt && corOpt) {
      resolvedSubNum = extractFirstNumber(subOpt.text?.en);
      resolvedCorNum = extractFirstNumber(corOpt.text?.en);
    }
  }

  if (resolvedSubNum !== null && resolvedCorNum !== null && resolvedSubNum !== resolvedCorNum) {
    const ratio = resolvedCorNum !== 0 ? Math.abs(resolvedSubNum / resolvedCorNum) : 0;
    const isSignError = resolvedSubNum === -resolvedCorNum;
    const isPowerOfTen = [10, 0.1, 100, 0.01].some((k) => Math.abs(ratio - k) < 1e-6);
    const isCloseDelta =
      Math.abs(resolvedSubNum - resolvedCorNum) / Math.max(Math.abs(resolvedCorNum), 1) <= 0.25;

    if (
      isSignError ||
      isPowerOfTen ||
      hasDigitTransposition(resolvedSubNum, resolvedCorNum) ||
      isCloseDelta
    ) {
      return {
        rootCategory: MISTAKE_CATEGORIES.CALCULATION_ERROR,
        confidence: 0.76,
        source,
        explanation: {
          en: `Your method is close, but a sign, decimal placement, or arithmetic slip changed the final value (${rawSub} vs ${rawCor}). ${question?.explanation?.en || ''}`.trim(),
          bn: `তোমার পদ্ধতি কাছাকাছি ছিল, কিন্তু চিহ্ন, দশমিক বা হিসাবের সামান্য ভুলে উত্তর পরিবর্তিত হয়েছে (${rawSub} বনাম ${rawCor})। ${question?.explanation?.bn || ''}`.trim()
        }
      };
    }
  }

  const formulaPattern = /(formula|equation|area|perimeter|volume|ohm|resistance|discriminant|interest|সূত্র|ক্ষেত্রফল|পরিসীমা|রোধ|নিরূপক)/i;
  if (
    formulaPattern.test(`${promptEn} ${promptBn} ${question?.topic || ''}`) &&
    (normSub.includes('^') ||
      normSub.includes('/') ||
      normSub.includes('*') ||
      normSub.includes('=') ||
      question?.type === 'mcq')
  ) {
    const subOverlap = computeKeywordOverlap(rawSub, question?.rubric?.keyConcepts || []);
    if (subOverlap > 0 && subOverlap < 0.6) {
      return {
        rootCategory: MISTAKE_CATEGORIES.FORMULA_CONFUSION,
        confidence: 0.72,
        source,
        explanation: {
          en: `You appear to have mixed up part of the formula or its terms. Verify every symbol before substituting values. ${question?.explanation?.en || ''}`.trim(),
          bn: `সূত্রের একটি অংশ বা চিহ্ন গুলিয়ে গেছে বলে মনে হচ্ছে। মান বসানোর আগে পুরো সূত্রটি যাচাই করো। ${question?.explanation?.bn || ''}`.trim()
        }
      };
    }
  }

  return {
    rootCategory: MISTAKE_CATEGORIES.CONCEPTUAL_MISUNDERSTANDING,
    confidence: normSub ? 0.64 : 0.55,
    source,
    explanation: {
      en: question?.explanation?.en
        ? `This points to a gap in the underlying concept. ${question.explanation.en}`
        : `Review the core concept behind "${question?.topic || 'this topic'}" before retrying.`,
      bn: question?.explanation?.bn
        ? `এটি মূল ধারণার একটি ঘাটতি নির্দেশ করছে। ${question.explanation.bn}`
        : `"${question?.topic || 'এই অধ্যায়ের'}" মূল ধারণাটি আরেকবার পড়ে চেষ্টা করো।`
    }
  };
}

export function resolveRepeatedCategory({
  rootCategory,
  priorMistakes = [],
  now = new Date()
}) {
  const {
    repeatedIfUnresolvedCount,
    repeatedTotalWindowDays,
    repeatedTotalCount
  } = adaptiveConfig.mistake;

  const unresolvedPriorCount = priorMistakes.filter(
    (m) => m.improvementStatus === IMPROVEMENT_STATUSES.UNRESOLVED
  ).length;

  const windowMs = repeatedTotalWindowDays * 24 * 60 * 60 * 1000;
  const recentPriorCount = priorMistakes.filter(
    (m) => now.getTime() - new Date(m.occurredAt || m.createdAt || now).getTime() <= windowMs
  ).length;

  const isRepeated =
    unresolvedPriorCount >= repeatedIfUnresolvedCount ||
    recentPriorCount >= repeatedTotalCount;

  return {
    isRepeated,
    mistakeCategory: isRepeated ? MISTAKE_CATEGORIES.REPEATED_MISTAKE : rootCategory,
    primaryRootCategory: rootCategory
  };
}

export function evaluateConceptImprovementStatus(conceptStat) {
  if (!conceptStat) return IMPROVEMENT_STATUSES.UNRESOLVED;

  const recentScores = conceptStat.recentScores || [];
  const windowScores = recentScores.slice(-adaptiveConfig.mastery.minConceptAttemptsForMastery);
  const recentAccuracy =
    windowScores.length > 0
      ? windowScores.reduce((acc, s) => acc + s, 0) / windowScores.length
      : 0;

  const isMastered =
    conceptStat.totalAttempts >= adaptiveConfig.mastery.minConceptAttemptsForMastery &&
    recentAccuracy >= adaptiveConfig.mastery.masteryAccuracyThreshold &&
    conceptStat.consecutiveCorrect >= 2 &&
    (conceptStat.distinctSuccessDays?.length || 0) >=
      adaptiveConfig.mastery.minDistinctDaysForMastery;

  if (isMastered) return IMPROVEMENT_STATUSES.MASTERED;
  if (conceptStat.consecutiveCorrect >= 1) return IMPROVEMENT_STATUSES.IMPROVING;
  return IMPROVEMENT_STATUSES.UNRESOLVED;
}

export async function diagnoseMistake({
  question,
  submittedAnswer,
  correctAnswer,
  priorMistakes = [],
  occurredAt = new Date()
}) {
  const conceptTag = slugifyConcept(question.conceptTag || `${question.subject}-${question.topic}`);

  let classified = null;
  if (!isDemoMode()) {
    const aiRes = await generateStructuredJson({
      systemInstruction:
        'You diagnose why a school student (Classes 5-12) answered a question incorrectly. Classify into ONE rootCategory from ["conceptual_misunderstanding","calculation_error","formula_confusion","misread_question"] and provide concise explanations in English and Bengali. Return JSON only: {"rootCategory":string,"confidence":number,"explanationEn":string,"explanationBn":string}.',
      userPrompt: JSON.stringify({
        classLevel: question.classLevel,
        subject: question.subject,
        topic: question.topic,
        conceptTag,
        questionPrompt: question.prompt?.en,
        options: (question.options || []).map((o) => `${o.id}: ${o.text?.en}`),
        correctAnswer,
        studentSubmittedAnswer: submittedAnswer
      }),
      schema: aiClassificationSchema,
      temperature: 0.15
    });

    if (
      aiRes.ok &&
      aiRes.data &&
      aiRes.data.confidence >= adaptiveConfig.mistake.minAiConfidence
    ) {
      classified = {
        rootCategory: aiRes.data.rootCategory,
        confidence: Number(aiRes.data.confidence.toFixed(2)),
        source: 'ai',
        explanation: {
          en: aiRes.data.explanationEn,
          bn: aiRes.data.explanationBn
        }
      };
    }
  }

  if (!classified) {
    classified = classifyMistakeRuleBased({
      question,
      submittedAnswer,
      correctAnswer
    });
  }

  const { isRepeated, mistakeCategory, primaryRootCategory } = resolveRepeatedCategory({
    rootCategory: classified.rootCategory,
    priorMistakes,
    now: occurredAt
  });

  const previousMistakesOnConcept = priorMistakes.length;
  const linkedMistakeIds = priorMistakes
    .slice(0, adaptiveConfig.mistake.maxLinkedHistory)
    .map((m) => m.id)
    .filter(Boolean);

  return {
    conceptTag,
    mistakeCategory,
    primaryRootCategory,
    classificationSource: classified.source,
    classificationConfidence: classified.confidence,
    previousMistakesOnConcept,
    linkedMistakeIds,
    improvementStatus: IMPROVEMENT_STATUSES.UNRESOLVED,
    misconceptionExplanation: {
      en: isRepeated
        ? `Repeated mistake (#${previousMistakesOnConcept + 1} on this concept). ${classified.explanation.en}`
        : classified.explanation.en,
      bn: isRepeated
        ? `পুনরাবৃত্ত ভুল (এই ধারণায় ${previousMistakesOnConcept + 1} নম্বর ভুল)। ${classified.explanation.bn}`
        : classified.explanation.bn
    }
  };
}

import { getAiStatus, isDemoMode } from '../config/gemini.js';
import { computeAdaptiveProgressUpdate } from '../services/adaptiveLearningService.js';
import { generateQuestions } from '../services/aiQuestionService.js';
import { createTutorReply } from '../services/aiTutorService.js';
import { evaluateQuestionAnswer } from '../services/evaluationService.js';
import { diagnoseMistake } from '../services/mistakeMemoryService.js';

export async function generateQuizQuestions(req, res, next) {
  try {
    const data = await generateQuestions(req.body);
    res.json({ success: true, data, aiMetadata: data.aiMetadata });
  } catch (err) {
    next(err);
  }
}

export async function evaluateAttempt(req, res, next) {
  try {
    const {
      classLevel,
      subject,
      topic,
      items,
      priorMistakesByConcept = {},
      existingTopicProgress = null
    } = req.body;

    const now = new Date();
    const evaluatedItems = [];
    const newMistakes = [];
    const runningPriorMap = structuredClone(priorMistakesByConcept);

    for (const item of items) {
      const evalRes = await evaluateQuestionAnswer(item, item.studentAnswer);

      let diagnosedMistake = null;
      if (!evalRes.isCorrect) {
        const priorForConcept = runningPriorMap[item.conceptTag] || [];
        diagnosedMistake = await diagnoseMistake({
          question: item,
          submittedAnswer: item.studentAnswer,
          correctAnswer: item.correctAnswer.en,
          priorMistakes: priorForConcept,
          occurredAt: now
        });

        const mistakeObj = {
          questionId: item.questionId,
          subject: item.subject,
          topic: item.topic,
          conceptTag: diagnosedMistake.conceptTag,
          conceptLabel: { en: item.topic, bn: item.topic },
          questionText: item.prompt.en,
          submittedAnswer: String(item.studentAnswer || '(blank)'),
          correctAnswer: item.correctAnswer.en,
          mistakeCategory: diagnosedMistake.mistakeCategory,
          primaryRootCategory: diagnosedMistake.primaryRootCategory,
          classificationSource: diagnosedMistake.classificationSource,
          classificationConfidence: diagnosedMistake.classificationConfidence,
          misconceptionExplanation: diagnosedMistake.misconceptionExplanation,
          previousMistakesOnConcept: diagnosedMistake.previousMistakesOnConcept,
          linkedMistakeIds: diagnosedMistake.linkedMistakeIds,
          improvementStatus: diagnosedMistake.improvementStatus,
          statusUpdatedAt: now.toISOString(),
          resolvedAt: null,
          occurredAt: now.toISOString()
        };

        newMistakes.push(mistakeObj);
        runningPriorMap[item.conceptTag] = [mistakeObj, ...priorForConcept];
      }

      evaluatedItems.push({
        questionId: item.questionId,
        topic: item.topic,
        conceptTag: item.conceptTag,
        difficulty: item.difficulty,
        type: item.type,
        promptSnapshot: item.prompt,
        optionsSnapshot: item.options || [],
        studentAnswer: item.studentAnswer,
        correctAnswer: item.correctAnswer.en,
        isCorrect: evalRes.isCorrect,
        score: evalRes.score,
        evaluationSource: evalRes.evaluationSource,
        evaluationFeedback: evalRes.evaluationFeedback,
        timeSpentSec: item.timeSpentSec || 0,
        diagnosedMistake
      });
    }

    // Group adaptive calculations by topic (usually 1 topic, or multi-topic for adaptive practice)
    const byTopic = new Map();
    for (const ev of evaluatedItems) {
      if (!byTopic.has(ev.topic)) byTopic.set(ev.topic, []);
      byTopic.get(ev.topic).push(ev);
    }

    const topicUpdates = [];
    for (const [tName, tItems] of byTopic.entries()) {
      const existingProg =
        existingTopicProgress && existingTopicProgress.topic === tName
          ? existingTopicProgress
          : existingTopicProgress?.[tName] || null;

      topicUpdates.push(
        computeAdaptiveProgressUpdate({
          existingProgress: existingProg,
          subject,
          topic: tName,
          classLevel,
          evaluatedItems: tItems,
          now
        })
      );
    }

    const totalQuestions = evaluatedItems.length;
    const correctCount = evaluatedItems.filter((i) => i.isCorrect).length;
    const earnedPoints = Number(
      evaluatedItems.reduce((acc, i) => acc + i.score, 0).toFixed(2)
    );

    res.json({
      success: true,
      data: {
        summary: {
          totalQuestions,
          correctCount,
          scorePercent: totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0,
          earnedPoints,
          maxPoints: totalQuestions
        },
        evaluatedItems,
        newMistakes,
        topicUpdates
      },
      aiMetadata: {
        isDemoMode: isDemoMode(),
        source: isDemoMode() ? 'demo_mode' : 'gemini',
        modelUsed: getAiStatus().model
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function tutorReply(req, res, next) {
  try {
    const data = await createTutorReply(req.body);
    res.json({ success: true, data, aiMetadata: data.aiMetadata });
  } catch (err) {
    next(err);
  }
}

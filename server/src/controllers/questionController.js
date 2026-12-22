import { getAiStatus, isDemoMode } from '../config/gemini.js';
import { evaluateQuestionAnswer } from '../services/evaluationService.js';
import { diagnoseMistake } from '../services/mistakeMemoryService.js';

export async function submitQuestion(req, res, next) {
  try {
    const { priorMistakes = [], ...questionItem } = req.body;
    const now = new Date();
    const evalRes = await evaluateQuestionAnswer(questionItem, questionItem.studentAnswer);

    let mistake = null;
    if (!evalRes.isCorrect) {
      const diagnosed = await diagnoseMistake({
        question: questionItem,
        submittedAnswer: questionItem.studentAnswer,
        correctAnswer: questionItem.correctAnswer.en,
        priorMistakes,
        occurredAt: now
      });

      mistake = {
        questionId: questionItem.questionId,
        subject: questionItem.subject,
        topic: questionItem.topic,
        conceptTag: diagnosed.conceptTag,
        questionText: questionItem.prompt.en,
        submittedAnswer: String(questionItem.studentAnswer || '(blank)'),
        correctAnswer: questionItem.correctAnswer.en,
        mistakeCategory: diagnosed.mistakeCategory,
        primaryRootCategory: diagnosed.primaryRootCategory,
        classificationSource: diagnosed.classificationSource,
        classificationConfidence: diagnosed.classificationConfidence,
        misconceptionExplanation: diagnosed.misconceptionExplanation,
        previousMistakesOnConcept: diagnosed.previousMistakesOnConcept,
        linkedMistakeIds: diagnosed.linkedMistakeIds,
        improvementStatus: diagnosed.improvementStatus,
        statusUpdatedAt: now.toISOString(),
        occurredAt: now.toISOString()
      };
    }

    res.json({
      success: true,
      data: {
        questionId: questionItem.questionId,
        isCorrect: evalRes.isCorrect,
        score: evalRes.score,
        evaluationSource: evalRes.evaluationSource,
        evaluationFeedback: evalRes.evaluationFeedback,
        mistake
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

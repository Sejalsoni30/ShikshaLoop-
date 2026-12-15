import { z } from 'zod';
import adaptiveConfig from '../config/adaptiveConfig.js';
import { isDemoMode } from '../config/gemini.js';
import {
  computeKeywordOverlap,
  extractFirstNumber,
  normalizeText
} from '../utils/textSimilarity.js';
import { generateStructuredJson } from './aiProviderService.js';

const shortAnswerGradeSchema = z.object({
  isCorrect: z.boolean(),
  score: z.number().min(0).max(1),
  feedbackEn: z.string().min(3),
  feedbackBn: z.string().min(3)
});

function evaluateMcq(question, studentAnswer) {
  const expectedId = String(question.correctAnswer?.en || '').trim().toUpperCase();
  const submitted = String(studentAnswer || '').trim();
  const submittedUpper = submitted.toUpperCase();

  const matchingOpt = (question.options || []).find((o) => o.id.toUpperCase() === expectedId);
  const exactOptionTextMatch =
    matchingOpt &&
    (normalizeText(submitted) === normalizeText(matchingOpt.text?.en) ||
      normalizeText(submitted) === normalizeText(matchingOpt.text?.bn));

  const isCorrect = submittedUpper === expectedId || Boolean(exactOptionTextMatch);
  return {
    isCorrect,
    score: isCorrect ? 1 : 0,
    evaluationSource: 'exact_match',
    evaluationFeedback: isCorrect
      ? {
          en: `Correct! ${question.explanation?.en || ''}`.trim(),
          bn: `সঠিক! ${question.explanation?.bn || ''}`.trim()
        }
      : {
          en: question.explanation?.en || `Correct option is ${expectedId}.`,
          bn: question.explanation?.bn || `সঠিক উত্তর হলো ${expectedId}।`
        }
  };
}

function evaluateShortAnswerByRubric(question, studentAnswer) {
  const demo = isDemoMode();
  const source = demo ? 'demo_mode' : 'rubric_fallback';
  const rawStudent = String(studentAnswer || '').trim();

  if (!rawStudent) {
    return {
      isCorrect: false,
      score: 0,
      evaluationSource: source,
      evaluationFeedback: {
        en: 'No answer was submitted.',
        bn: 'কোনো উত্তর জমা দেওয়া হয়নি।'
      }
    };
  }

  const expectedEn = question.correctAnswer?.en || '';
  const expectedBn = question.correctAnswer?.bn || expectedEn;

  if (
    normalizeText(rawStudent) === normalizeText(expectedEn) ||
    normalizeText(rawStudent) === normalizeText(expectedBn)
  ) {
    return {
      isCorrect: true,
      score: 1,
      evaluationSource: source,
      evaluationFeedback: {
        en: `Exact concept match! ${question.explanation?.en || ''}`.trim(),
        bn: `সঠিক উত্তর! ${question.explanation?.bn || ''}`.trim()
      }
    };
  }

  const expectedNum = extractFirstNumber(expectedEn);
  const studentNum = extractFirstNumber(rawStudent);
  const tolerance = question.rubric?.numericTolerance ?? 0.02;

  if (expectedNum !== null && studentNum !== null) {
    const diff = Math.abs(expectedNum - studentNum);
    const allowed = Math.max(Math.abs(expectedNum) * tolerance, tolerance);
    const numMatch = diff <= allowed;
    const score = numMatch ? 1 : 0;
    return {
      isCorrect: numMatch,
      score,
      evaluationSource: source,
      evaluationFeedback: numMatch
        ? {
            en: `Correct numerical answer (${expectedEn}). ${question.explanation?.en || ''}`.trim(),
            bn: `সঠিক গাণিতিক উত্তর (${expectedBn})। ${question.explanation?.bn || ''}`.trim()
          }
        : {
            en: `Expected ${expectedEn}, but received ${rawStudent}. ${question.explanation?.en || ''}`.trim(),
            bn: `সঠিক মান ${expectedBn}, কিন্তু আপনার উত্তর ${rawStudent}। ${question.explanation?.bn || ''}`.trim()
          }
    };
  }

  const keywords = [
    ...(question.rubric?.keyConcepts || []),
    ...(question.rubric?.keywords || [])
  ];
  const overlap = computeKeywordOverlap(rawStudent, keywords);
  const passThreshold = adaptiveConfig.mistake.shortAnswerPassScore;
  const isCorrect = overlap >= passThreshold;
  const score = Number(Math.min(1, overlap).toFixed(2));

  return {
    isCorrect,
    score,
    evaluationSource: source,
    evaluationFeedback: isCorrect
      ? {
          en: `Good understanding of key concepts. ${question.explanation?.en || ''}`.trim(),
          bn: `মূল ধারণাগুলো সঠিকভাবে উল্লেখ করেছ। ${question.explanation?.bn || ''}`.trim()
        }
      : {
          en: `Partial or missing key concepts (${Math.round(score * 100)}% rubric match). ${question.explanation?.en || ''}`.trim(),
          bn: `মূল ধারণার কিছু অংশ অনুপস্থিত (${Math.round(score * 100)}% মিল)। ${question.explanation?.bn || ''}`.trim()
        }
  };
}

export async function evaluateQuestionAnswer(question, studentAnswer) {
  if (question.type === 'mcq') {
    return evaluateMcq(question, studentAnswer);
  }

  const rawStudent = String(studentAnswer || '').trim();
  if (rawStudent && !isDemoMode()) {
    const aiRes = await generateStructuredJson({
      systemInstruction:
        'You are a fair West Bengal school examiner (Classes 5-12). Grade a short student answer against the reference answer and rubric. Respond ONLY in JSON matching { "isCorrect": boolean, "score": number (0..1), "feedbackEn": string, "feedbackBn": string }.',
      userPrompt: JSON.stringify({
        subject: question.subject,
        topic: question.topic,
        classLevel: question.classLevel,
        promptEn: question.prompt?.en,
        referenceAnswer: question.correctAnswer?.en,
        rubricKeywords: question.rubric?.keyConcepts || question.rubric?.keywords || [],
        studentAnswer: rawStudent
      }),
      schema: shortAnswerGradeSchema,
      temperature: 0.1
    });

    if (aiRes.ok && aiRes.data) {
      const pass = aiRes.data.score >= adaptiveConfig.mistake.shortAnswerPassScore && aiRes.data.isCorrect;
      return {
        isCorrect: pass,
        score: aiRes.data.score,
        evaluationSource: 'ai',
        evaluationFeedback: {
          en: aiRes.data.feedbackEn,
          bn: aiRes.data.feedbackBn
        }
      };
    }
  }

  return evaluateShortAnswerByRubric(question, rawStudent);
}

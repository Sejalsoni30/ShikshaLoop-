import { z } from 'zod';
import { getAiStatus, isDemoMode } from '../config/gemini.js';
import { slugifyConcept } from '../utils/textSimilarity.js';
import { generateStructuredJson } from './aiProviderService.js';

const generatedQuestionSchema = z.object({
  questions: z
    .array(
      z.object({
        type: z.enum(['mcq', 'short_answer']),
        conceptTag: z.string().min(2),
        promptEn: z.string().min(8),
        promptBn: z.string().min(8),
        options: z
          .array(
            z.object({
              id: z.string().min(1),
              textEn: z.string().min(1),
              textBn: z.string().min(1)
            })
          )
          .optional()
          .default([]),
        correctAnswerEn: z.string().min(1),
        correctAnswerBn: z.string().min(1),
        keywords: z.array(z.string()).optional().default([]),
        explanationEn: z.string().min(5),
        explanationBn: z.string().min(5)
      })
    )
    .min(1)
});

function buildDemoTemplateQuestion({ classLevel, subject, topic, difficulty, index }) {
  const conceptSlug = slugifyConcept(`${subject}-${topic}-concept-${index + 1}`);
  const isMath = subject === 'Mathematics';
  const a = index + 2;
  const b = index + 5;

  if (isMath) {
    const ans = a * 3 + b;
    return {
      subject,
      topic,
      conceptTag: conceptSlug,
      classLevel,
      difficulty,
      type: 'mcq',
      prompt: {
        en: `[Practice] If x = 3, find the value of ${a}x + ${b} in ${topic}.`,
        bn: `[অনুশীলন] যদি x = 3 হয়, তবে ${topic} অধ্যায়ে ${a}x + ${b}-এর মান কত?`
      },
      options: [
        { id: 'A', text: { en: String(ans), bn: String(ans) } },
        { id: 'B', text: { en: String(ans - 2), bn: String(ans - 2) } },
        { id: 'C', text: { en: String(-ans), bn: String(-ans) } },
        { id: 'D', text: { en: String(a + b + 3), bn: String(a + b + 3) } }
      ],
      correctAnswer: { en: 'A', bn: 'A' },
      rubric: { keywords: [String(ans)], keyConcepts: ['substitution', 'linear evaluation'] },
      explanation: {
        en: `Substitute x = 3: ${a}(3) + ${b} = ${a * 3} + ${b} = ${ans}.`,
        bn: `x = 3 বসালে পাই: ${a}(3) + ${b} = ${a * 3} + ${b} = ${ans}।`
      },
      commonMisconceptions: [
        {
          wrongAnswerPattern: 'D',
          category: 'formula_confusion',
          explanation: {
            en: 'Remember that ax means multiplication (a × x), not addition (a + x).',
            bn: 'মনে রাখো, ax মানে গুণ (a × x), যোগ নয়।'
          }
        },
        {
          wrongAnswerPattern: 'C',
          category: 'calculation_error',
          explanation: {
            en: 'Check the sign: multiplying two positive numbers stays positive.',
            bn: 'চিহ্ন যাচাই করো: দুটি ধনাত্মক সংখ্যার গুণফল ধনাত্মক হয়।'
          }
        }
      ],
      source: 'curated'
    };
  }

  return {
    subject,
    topic,
    conceptTag: conceptSlug,
    classLevel,
    difficulty,
    type: 'short_answer',
    prompt: {
      en: `[Practice] In ${subject} (${topic}), explain the key principle behind ${topic} in 1-2 sentences.`,
      bn: `[অনুশীলন] ${subject} (${topic}) অধ্যায়ে মূল নীতিটি ১-২টি বাক্যে ব্যাখ্যা করো।`
    },
    options: [],
    correctAnswer: {
      en: `${topic} principle relationship force energy matter`,
      bn: `${topic} মূল নীতি ও সম্পর্ক`
    },
    rubric: {
      keywords: [topic.split(' ')[0].toLowerCase(), 'principle', 'relationship', 'concept'],
      keyConcepts: [topic.split(' ')[0].toLowerCase(), 'causes', 'effect']
    },
    explanation: {
      en: `A strong answer clearly states the core principle of ${topic} and how quantities relate.`,
      bn: `একটি ভালো উত্তরে ${topic}-এর মূল নীতি ও সম্পর্ক স্পষ্টভাবে উল্লেখ থাকে।`
    },
    commonMisconceptions: [],
    source: 'curated'
  };
}

export async function generateQuestions({ classLevel, subject, topic, difficulty, count }) {
  const aiStatus = getAiStatus();
  if (!isDemoMode()) {
    const aiRes = await generateStructuredJson({
      systemInstruction:
        'Generate West Bengal school curriculum (WBBSE/WBCHSE) questions in both English and Bengali. Return JSON matching {"questions":[...]} with valid MCQs (4 options A,B,C,D) or short_answer items.',
      userPrompt: JSON.stringify({
        classLevel,
        subject,
        topic,
        difficulty,
        count: Math.min(count, 6)
      }),
      schema: generatedQuestionSchema,
      temperature: 0.35
    });

    if (aiRes.ok && aiRes.data?.questions?.length) {
      return {
        questions: aiRes.data.questions.map((q) => ({
          subject,
          topic,
          conceptTag: slugifyConcept(q.conceptTag),
          classLevel,
          difficulty,
          type: q.type,
          prompt: { en: q.promptEn, bn: q.promptBn },
          options: (q.options || []).map((o) => ({
            id: o.id,
            text: { en: o.textEn, bn: o.textBn }
          })),
          correctAnswer: { en: q.correctAnswerEn, bn: q.correctAnswerBn },
          rubric: {
            keywords: q.keywords || [],
            keyConcepts: q.keywords || []
          },
          explanation: { en: q.explanationEn, bn: q.explanationBn },
          commonMisconceptions: [],
          source: 'ai_generated'
        })),
        aiMetadata: {
          isDemoMode: false,
          source: 'gemini',
          modelUsed: aiRes.modelUsed
        }
      };
    }
  }

  const demoQuestions = Array.from({ length: Math.min(count, 4) }).map((_, idx) =>
    buildDemoTemplateQuestion({ classLevel, subject, topic, difficulty, index: idx })
  );

  return {
    questions: demoQuestions,
    aiMetadata: {
      isDemoMode: true,
      source: isDemoMode() ? 'demo_mode' : 'rule_fallback',
      modelUsed: aiStatus.model
    }
  };
}

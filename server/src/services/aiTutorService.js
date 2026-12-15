import { getAiStatus, isDemoMode } from '../config/gemini.js';
import { generateTutorText } from './aiProviderService.js';

function mapIntentToMode(intent = 'ask') {
  const map = {
    ask: 'socratic_hint',
    explain_wrong: 'socratic_hint',
    step_by_step: 'step_by_step',
    simpler_example: 'simpler_example',
    practice_question: 'practice_prompt'
  };
  return map[intent] || 'socratic_hint';
}

function buildSocraticSystemInstruction({ classLevel, board, language, injectedMistakes, intent }) {
  const langLabel = language === 'bn' ? 'Bengali (বাংলা)' : 'English';
  const mistakeContext = injectedMistakes.length
    ? injectedMistakes
        .map(
          (m, idx) =>
            `${idx + 1}. [${m.subject} | ${m.topic} | ${m.mistakeCategory} | status=${m.improvementStatus} | prior=${m.previousMistakesOnConcept}] Question: "${m.questionText}" | Student answered: "${m.submittedAnswer}" | Correct: "${m.correctAnswer}"`
        )
        .join('\n')
    : 'No prior mistakes recorded yet.';

  return [
    `You are ShikshaLoop's Socratic AI Personal Tutor for a West Bengal (${board}) Class ${classLevel} student.`,
    `Always respond in ${langLabel}, keeping explanations warm, age-appropriate, clear, and curriculum-aligned.`,
    'CRITICAL SOCRATIC GUARDRAILS:',
    '1. Do NOT immediately hand out final answers when the student asks for help solving a problem. First acknowledge what they tried, highlight the specific misconception, and guide them with 1-2 short hints and a diagnostic question.',
    '2. Only confirm or summarize the final result after walking through the reasoning step-by-step.',
    `3. Current requested pedagogical mode: ${intent}.`,
    '4. Never reference student PII (name or email).',
    '',
    'RELEVANT STUDENT MISTAKE MEMORY:',
    mistakeContext
  ].join('\n');
}

function buildDemoSocraticReply({
  language,
  intent,
  userMessage,
  focusMistake,
  injectedMistakes,
  classLevel
}) {
  const isBn = language === 'bn';
  const activeMistake = focusMistake || injectedMistakes[0] || null;
  const conceptName = activeMistake?.topic || 'this concept';

  if (intent === 'simpler_example') {
    if (isBn) {
      return activeMistake
        ? `চল, "${conceptName}" বিষয়টি একটি সহজ উদাহরণ দিয়ে বুঝি!\n\nতোমার আগের ভুলে (${activeMistake.mistakeCategory.replace(/_/g, ' ')}) দেখা গিয়েছিল তুমি "${activeMistake.submittedAnswer}" লিখেছিলে।\n\nসহজ চিন্তা: কোনো বড় সূত্র বা সংখ্যা বসানোর আগে ছোট একটি সংখ্যা (যেমন 1 বা 2) দিয়ে পরীক্ষা করে দেখো সম্পর্কটি কাজ করছে কিনা।\n\nবল তো, "${activeMistake.questionText}" প্রশ্নের প্রথম ধাপে কোন তথ্যটি দেওয়া আছে?`
        : `চলো একটি সহজ বাস্তব উদাহরণ দিয়ে শুরু করি! শ্রেণি ${classLevel}-এর এই ধারণায় প্রথমে ছোট সংখ্যা নিয়ে চিন্তা করো। তোমার প্রশ্নের কোন অংশটি সবচেয়ে জটিল মনে হচ্ছে?`;
    }
    return activeMistake
      ? `Let's break "${conceptName}" down with a much simpler everyday example!\n\nIn your recorded mistake (${activeMistake.mistakeCategory.replace(/_/g, ' ')}), you answered "${activeMistake.submittedAnswer}". Instead of jumping straight to the full question, test the rule with small numbers like 1 or 2 first.\n\nQuick check for you: looking back at "${activeMistake.questionText}", what is the very first given value or condition you notice?`
      : `Let's make this super simple for Class ${classLevel}! Try replacing large values with small whole numbers (like 2 and 3) first so you can see the pattern. Which part of "${userMessage}" feels unclear right now?`;
  }

  if (intent === 'step_by_step') {
    if (isBn) {
      return activeMistake
        ? `ধাপে ধাপে সমাধানের ইঙ্গিত (${conceptName}):\n\n১) প্রথমে দেখো প্রশ্নে কী বের করতে বলা হয়েছে: "${activeMistake.questionText}"।\n২) তোমার উত্তর "${activeMistake.submittedAnswer}"-এ "${activeMistake.misconceptionExplanation?.bn || ''}" ধরনের বিভ্রান্তি হয়েছে।\n৩) এখন নিজের খাতায় প্রথম ধাপটি লিখে বলো: সঠিক সূত্র বা নিয়মটি এখানে কী হবে?`
        : `ধাপে ধাপে এগোনো যাক:\n১) প্রশ্নে দেওয়া তথ্যগুলো আলাদা করে লেখো।\n২) কোন সূত্র বা নিয়ম প্রযোজ্য তা চিহ্নিত করো।\n৩) প্রথম ধাপটি করে এখানে লেখো, তারপর আমি পরের ধাপ যাচাই করে দেব!`;
    }
    return activeMistake
      ? `Let's walk through "${conceptName}" step-by-step (without skipping to the end!):\n\nStep 1: Re-read what the prompt actually asks: "${activeMistake.questionText}".\nStep 2: Notice your previous attempt ("${activeMistake.submittedAnswer}") had a ${activeMistake.mistakeCategory.replace(/_/g, ' ')} gap.\nStep 3 (Your turn): Before substituting numbers, write down the exact rule or formula that connects the given values—what do you get for Step 1?`
      : `Let's solve this step-by-step:\n1) List every known quantity and unit from your question.\n2) Identify the single rule or formula linking them.\n3) Try writing just the first equation or sentence, and share it with me so we check it together!`;
  }

  if (intent === 'practice_question') {
    if (isBn) {
      return activeMistake
        ? `"${conceptName}" ঝালিয়ে নেওয়ার জন্য একটি ছোট অনুশীলন প্রশ্ন:\n\nপ্রশ্ন: "${activeMistake.questionText}"-এর অনুরূপ একটি সমস্যায়, প্রথমে কোন দুটি রাশি বা শর্ত যাচাই করা সবচেয়ে জরুরি? তোমার যুক্তি ১-২ লাইনে লেখো।`
        : `শ্রেণি ${classLevel}-এর জন্য একটি ছোট অনুশীলন: তুমি যে বিষয়টি জিজ্ঞাসা করেছ, তার মূল সূত্রটি নিজের ভাষায় ১টি উদাহরণসহ লিখে দেখাও।`;
    }
    return activeMistake
      ? `Here is a quick Socratic check-in question to strengthen "${conceptName}":\n\nSuppose you face a problem similar to "${activeMistake.questionText}". Before computing anything, what single trap should you double-check based on your past attempt ("${activeMistake.submittedAnswer}")? Reply with your reasoning in 1-2 lines!`
      : `Quick practice check for Class ${classLevel}: In your own words, what condition must hold true before applying the rule in your question? Give it a try!`;
  }

  if (isBn) {
    return activeMistake
      ? `আমি তোমার ভুল স্মৃতি দেখেছি — "${activeMistake.topic}" অধ্যায়ে তুমি ইতিমধ্যেই ${activeMistake.previousMistakesOnConcept + 1} বার এই ধারণায় সমস্যায় পড়েছ।\n\nতোমার উত্তর ছিল: "${activeMistake.submittedAnswer}"। ${activeMistake.misconceptionExplanation?.bn || ''}\n\nআমি সরাসরি উত্তর বলব না — বলো তো, এই প্রশ্নের শর্ত অনুযায়ী তোমার উত্তরটি কেন ঠিক নয় বলে এখন মনে হচ্ছে?`
      : `তোমার প্রশ্নটি দারুণ! শ্রেণি ${classLevel}-এর এই ধারণাটি বোঝার জন্য প্রথমে বলো: তুমি নিজে এই সমস্যাটি সমাধান করার জন্য কোন প্রথম ধাপটি ভেবেছ?`;
  }

  return activeMistake
    ? `I checked your Mistake Memory for "${activeMistake.topic}" (recorded ${activeMistake.previousMistakesOnConcept + 1} time(s) on this concept).\n\nYou answered "${activeMistake.submittedAnswer}". Hint: ${activeMistake.misconceptionExplanation?.en || 'Double-check the core rule carefully.'}\n\nInstead of giving away the answer right away—looking at that hint, what would you change in your first step?`
    : `Great question! To build strong understanding for Class ${classLevel}, let's start from what you already know: how would you set up the first step of "${userMessage}"?`;
}

export async function createTutorReply({
  classLevel = 10,
  board = 'WBBSE',
  language = 'en',
  intent = 'ask',
  message,
  history = [],
  focusMistake = null,
  injectedMistakes = []
}) {
  let replyText = null;
  let replySource = isDemoMode() ? 'demo_mode' : 'fallback';
  let modelUsed = null;

  if (!isDemoMode()) {
    const systemInstruction = buildSocraticSystemInstruction({
      classLevel,
      board,
      language,
      injectedMistakes,
      intent
    });

    const aiRes = await generateTutorText({
      systemInstruction,
      history,
      userMessage: message.trim()
    });

    if (aiRes.ok && aiRes.text) {
      replyText = aiRes.text;
      replySource = 'gemini';
      modelUsed = aiRes.modelUsed;
    }
  }

  if (!replyText) {
    replyText = buildDemoSocraticReply({
      language,
      intent,
      userMessage: message.trim(),
      focusMistake,
      injectedMistakes,
      classLevel
    });
  }

  return {
    reply: {
      role: 'tutor',
      content: replyText,
      mode: mapIntentToMode(intent),
      source: replySource,
      createdAt: new Date().toISOString()
    },
    aiMetadata: {
      isDemoMode: isDemoMode() || replySource === 'demo_mode',
      source: replySource,
      modelUsed: modelUsed || getAiStatus().model
    }
  };
}

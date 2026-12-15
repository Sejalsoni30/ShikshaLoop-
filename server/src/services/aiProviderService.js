import env from '../config/env.js';
import { getAiStatus, isDemoMode } from '../config/gemini.js';
import logger from '../utils/logger.js';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

async function callGeminiApi(payload) {
  if (isDemoMode()) {
    return { ok: false, isDemoMode: true, reason: 'DEMO_MODE', data: null };
  }

  const url = `${GEMINI_API_BASE}/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(env.GEMINI_TIMEOUT_MS)
    });

    if (!response.ok) {
      logger.warn('Gemini API returned non-200 status', { status: response.status });
      return { ok: false, isDemoMode: false, reason: `HTTP_${response.status}`, data: null };
    }

    const json = await response.json();
    const candidateText = json?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();

    if (!candidateText) {
      return { ok: false, isDemoMode: false, reason: 'EMPTY_RESPONSE', data: null };
    }

    return { ok: true, isDemoMode: false, modelUsed: env.GEMINI_MODEL, text: candidateText };
  } catch (err) {
    logger.warn('Gemini API call failed, falling back cleanly', { error: err.message });
    return { ok: false, isDemoMode: false, reason: 'REQUEST_ERROR', data: null };
  }
}

export async function generateStructuredJson({ systemInstruction, userPrompt, schema, temperature = 0.2 }) {
  const aiStatus = getAiStatus();
  if (aiStatus.isDemoMode) {
    return { ok: false, isDemoMode: true, source: 'demo_mode', modelUsed: null, data: null };
  }

  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }]
      }
    ],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json'
    }
  };

  const result = await callGeminiApi(payload);
  if (!result.ok) {
    return {
      ok: false,
      isDemoMode: false,
      source: 'rule_fallback',
      modelUsed: null,
      data: null
    };
  }

  try {
    const cleaned = result.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsedJson = JSON.parse(cleaned);
    const validated = schema ? schema.safeParse(parsedJson) : { success: true, data: parsedJson };

    if (!validated.success) {
      logger.warn('Gemini JSON failed Zod validation', { issues: validated.error?.issues?.length });
      return { ok: false, isDemoMode: false, source: 'rule_fallback', modelUsed: null, data: null };
    }

    return {
      ok: true,
      isDemoMode: false,
      source: 'gemini',
      modelUsed: result.modelUsed,
      data: validated.data
    };
  } catch {
    return { ok: false, isDemoMode: false, source: 'rule_fallback', modelUsed: null, data: null };
  }
}

export async function generateTutorText({ systemInstruction, history = [], userMessage, temperature = 0.45 }) {
  const aiStatus = getAiStatus();
  if (aiStatus.isDemoMode) {
    return { ok: false, isDemoMode: true, source: 'demo_mode', modelUsed: null, text: null };
  }

  const contents = [
    ...history.slice(-8).map((msg) => ({
      role: msg.role === 'student' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }]
    }
  ];

  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: 550
    }
  };

  const result = await callGeminiApi(payload);
  if (!result.ok) {
    return { ok: false, isDemoMode: false, source: 'fallback', modelUsed: null, text: null };
  }

  return {
    ok: true,
    isDemoMode: false,
    source: 'gemini',
    modelUsed: result.modelUsed,
    text: result.text
  };
}

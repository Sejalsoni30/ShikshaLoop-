import env from './env.js';

export function isDemoMode() {
  if (process.env.AI_DEMO_MODE === 'true') return true;
  return env.AI_DEMO_MODE || !env.GEMINI_API_KEY || env.GEMINI_API_KEY.trim().length < 10;
}

export function getAiStatus() {
  const demo = isDemoMode();
  return {
    mode: demo ? 'demo' : 'live',
    isDemoMode: demo,
    provider: 'gemini',
    model: demo ? null : env.GEMINI_MODEL,
    timeoutMs: env.GEMINI_TIMEOUT_MS
  };
}

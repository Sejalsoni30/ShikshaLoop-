/**
 * Deterministic normalization, numeric extraction, and rubric overlap helpers
 * used for short-answer fallback grading and rule-based mistake classification.
 */

export function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s./+-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyConcept(text) {
  return String(text || 'general-concept')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'general-concept';
}

export function extractFirstNumber(text) {
  const cleaned = String(text || '').replace(/,/g, '').trim();
  const fractionMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
  if (fractionMatch && Number(fractionMatch[2]) !== 0) {
    return Number(fractionMatch[1]) / Number(fractionMatch[2]);
  }
  const numMatch = cleaned.match(/[+-]?\d+(?:\.\d+)?/);
  if (!numMatch) return null;
  const num = Number(numMatch[0]);
  return Number.isFinite(num) ? num : null;
}

export function tokenizeWords(text) {
  const STOP_WORDS = new Set([
    'the', 'is', 'are', 'was', 'were', 'a', 'an', 'of', 'to', 'in', 'on', 'for',
    'and', 'or', 'by', 'with', 'that', 'this', 'it', 'as', 'at', 'from', 'be'
  ]);
  return normalizeText(text)
    .split(' ')
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export function computeKeywordOverlap(studentAnswer, keywords = []) {
  if (!keywords || keywords.length === 0) return 0;
  const normalizedAns = normalizeText(studentAnswer);
  if (!normalizedAns) return 0;

  let matched = 0;
  for (const kw of keywords) {
    const normKw = normalizeText(kw);
    if (!normKw) continue;
    if (normalizedAns.includes(normKw)) {
      matched += 1;
    } else {
      const kwTokens = tokenizeWords(normKw);
      if (kwTokens.length > 0 && kwTokens.every((t) => normalizedAns.includes(t))) {
        matched += 1;
      }
    }
  }
  return matched / keywords.length;
}

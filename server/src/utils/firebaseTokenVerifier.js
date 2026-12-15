import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { UnauthorizedError } from './appError.js';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts = null;
let certsExpiresAt = 0;
let customVerifier = null;

/**
 * Allows automated tests to inject an offline verifier without hitting Google's public cert endpoint.
 */
export function setCustomTokenVerifier(fn) {
  customVerifier = fn;
}

async function getGooglePublicCerts() {
  if (cachedCerts && Date.now() < certsExpiresAt) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    signal: AbortSignal.timeout(5000)
  });

  if (!res.ok) {
    throw new UnauthorizedError('Unable to fetch Firebase verification certificates');
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  cachedCerts = await res.json();
  certsExpiresAt = Date.now() + maxAgeMs;
  return cachedCerts;
}

export async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new UnauthorizedError('Missing Firebase ID token');
  }

  if (customVerifier) {
    return customVerifier(idToken);
  }

  const decodedComplete = jwt.decode(idToken, { complete: true });
  if (!decodedComplete?.header?.kid || decodedComplete.header.alg !== 'RS256') {
    throw new UnauthorizedError('Malformed Firebase ID token header');
  }

  const certs = await getGooglePublicCerts();
  const certPem = certs[decodedComplete.header.kid];
  if (!certPem) {
    throw new UnauthorizedError('Firebase ID token key ID not recognized');
  }

  const expectedIssuer = `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`;
  const payload = jwt.verify(idToken, certPem, {
    algorithms: ['RS256'],
    audience: env.FIREBASE_PROJECT_ID,
    issuer: expectedIssuer
  });

  if (!payload?.sub || typeof payload.sub !== 'string') {
    throw new UnauthorizedError('Firebase ID token missing subject');
  }

  return {
    uid: payload.sub,
    email: payload.email || null,
    provider: payload.firebase?.sign_in_provider || 'password'
  };
}

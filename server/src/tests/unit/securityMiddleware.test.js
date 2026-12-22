import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { parseAllowedOrigins } from '../../config/env.js';
import { setCustomTokenVerifier } from '../../utils/firebaseTokenVerifier.js';

process.env.AI_DEMO_MODE = 'true';

describe('API Hardening — Helmet, ALLOWED_ORIGINS CORS & Dual Rate Limiters', () => {
  const originalAllowedOrigins = process.env.ALLOWED_ORIGINS;

  beforeEach(() => {
    setCustomTokenVerifier(async (token) => {
      if (token === 'token_user_a') {
        return { uid: 'user_a', email: 'a@example.com', provider: 'password' };
      }
      if (token === 'token_user_b') {
        return { uid: 'user_b', email: 'b@example.com', provider: 'password' };
      }
      throw new Error('Invalid token');
    });
  });

  afterEach(() => {
    setCustomTokenVerifier(null);
    if (originalAllowedOrigins === undefined) {
      delete process.env.ALLOWED_ORIGINS;
    } else {
      process.env.ALLOWED_ORIGINS = originalAllowedOrigins;
    }
  });

  it('sets Helmet security headers on both / and /api/v1 routes', async () => {
    const app = createApp();

    const rootRes = await request(app).get('/health');
    expect(rootRes.status).toBe(200);
    expect(rootRes.headers['x-content-type-options']).toBe('nosniff');
    expect(rootRes.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(rootRes.headers['x-powered-by']).toBeUndefined();

    const v1Res = await request(app).get('/api/v1/health');
    expect(v1Res.status).toBe(200);
    expect(v1Res.headers['x-content-type-options']).toBe('nosniff');
    expect(v1Res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });

  it('defaults ALLOWED_ORIGINS to http://localhost:5173 and blocks unlisted origins', async () => {
    delete process.env.ALLOWED_ORIGINS;
    expect(parseAllowedOrigins()).toEqual(['http://localhost:5173']);

    const app = createApp();

    const allowedRes = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(allowedRes.headers['access-control-allow-credentials']).toBe('true');

    const blockedRes = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://untrusted.example.com');
    expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();

    const blockedDefault5174 = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:5174');
    expect(blockedDefault5174.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows only comma-separated origins configured in ALLOWED_ORIGINS', async () => {
    process.env.ALLOWED_ORIGINS = 'https://app.shikshaloop.in/, https://preview.shikshaloop.in';
    const app = createApp();

    const allowedPrimary = await request(app)
      .get('/health')
      .set('Origin', 'https://app.shikshaloop.in');
    expect(allowedPrimary.headers['access-control-allow-origin']).toBe('https://app.shikshaloop.in');

    const allowedSecondary = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://preview.shikshaloop.in');
    expect(allowedSecondary.headers['access-control-allow-origin']).toBe(
      'https://preview.shikshaloop.in'
    );

    const rejectedLocal = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');
    expect(rejectedLocal.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('advertises default 100/15m limit on general routes and 20/15m limit on Gemini AI endpoints', async () => {
    const app = createApp({ enableRateLimitInTest: true });

    const generalRes = await request(app).get('/api/v1/health');
    expect(generalRes.status).toBe(200);
    expect(generalRes.headers['ratelimit-limit']).toBe('100');
    expect(generalRes.headers['ratelimit-remaining']).toBe('99');
    expect(generalRes.headers['ratelimit-policy']).toBe('100;w=900');
    expect(generalRes.headers['ratelimit-reset']).toBeDefined();
    expect(generalRes.headers['x-ratelimit-limit']).toBeUndefined();

    const aiRes = await request(app)
      .post('/api/v1/ai/tutor/reply')
      .set('Authorization', 'Bearer token_user_a')
      .send({ message: 'Help me factor x^2 - 4' });
    expect(aiRes.status).toBe(200);
    expect(aiRes.headers['ratelimit-limit']).toBe('20');
    expect(aiRes.headers['ratelimit-remaining']).toBe('19');
    expect(aiRes.headers['ratelimit-policy']).toBe('20;w=900');
    expect(aiRes.headers['ratelimit-reset']).toBeDefined();
  });

  it('returns rate-limit headers and 429 error JSON when general route limit is exceeded across / and /api/v1', async () => {
    const app = createApp({
      enableRateLimitInTest: true,
      globalRateLimit: { max: 3, windowMs: 900000 },
      aiRateLimit: { max: 2, windowMs: 900000 }
    });

    // AI calls should NOT consume general route quota
    const aiOk = await request(app)
      .post('/ai/tutor/reply')
      .set('Authorization', 'Bearer token_user_a')
      .send({ message: 'Quick hint?' });
    expect(aiOk.status).toBe(200);
    expect(aiOk.headers['ratelimit-limit']).toBe('2');

    const r1 = await request(app).get('/health');
    expect(r1.status).toBe(200);
    expect(r1.headers['ratelimit-limit']).toBe('3');
    expect(r1.headers['ratelimit-remaining']).toBe('2');

    const r2 = await request(app).get('/api/v1/health');
    expect(r2.status).toBe(200);
    expect(r2.headers['ratelimit-remaining']).toBe('1');

    const r3 = await request(app).get('/');
    expect(r3.status).toBe(200);
    expect(r3.headers['ratelimit-remaining']).toBe('0');

    const r4 = await request(app).get('/api/v1/health');
    expect(r4.status).toBe(429);
    expect(r4.headers['ratelimit-limit']).toBe('3');
    expect(r4.headers['ratelimit-remaining']).toBe('0');
    expect(r4.headers['retry-after']).toBeDefined();
    expect(r4.body).toEqual({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again in 15 minutes.',
        details: []
      }
    });
  });

  it('enforces stricter AI rate limit per user/IP across /ai and /api/v1/ai and returns 429 error JSON', async () => {
    const app = createApp({
      enableRateLimitInTest: true,
      globalRateLimit: { max: 100, windowMs: 900000 },
      aiRateLimit: { max: 2, windowMs: 900000 }
    });

    const payload = { message: 'Explain discriminant' };

    const a1 = await request(app)
      .post('/api/v1/ai/tutor/reply')
      .set('Authorization', 'Bearer token_user_a')
      .send(payload);
    expect(a1.status).toBe(200);
    expect(a1.headers['ratelimit-limit']).toBe('2');
    expect(a1.headers['ratelimit-remaining']).toBe('1');

    const a2 = await request(app)
      .post('/ai/tutor/reply')
      .set('Authorization', 'Bearer token_user_a')
      .send(payload);
    expect(a2.status).toBe(200);
    expect(a2.headers['ratelimit-remaining']).toBe('0');

    const a3 = await request(app)
      .post('/api/v1/ai/tutor/reply')
      .set('Authorization', 'Bearer token_user_a')
      .send(payload);
    expect(a3.status).toBe(429);
    expect(a3.headers['ratelimit-limit']).toBe('2');
    expect(a3.headers['ratelimit-remaining']).toBe('0');
    expect(a3.headers['retry-after']).toBeDefined();
    expect(a3.body).toEqual({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Gemini AI request limit reached. Please wait before sending another AI request.',
        details: []
      }
    });

    // Different authenticated user retains independent AI quota even on same IP
    const b1 = await request(app)
      .post('/api/v1/ai/tutor/reply')
      .set('Authorization', 'Bearer token_user_b')
      .send(payload);
    expect(b1.status).toBe(200);
    expect(b1.headers['ratelimit-limit']).toBe('2');
    expect(b1.headers['ratelimit-remaining']).toBe('1');

    // Unauthenticated requests to AI endpoints are also rate-limited by IP
    const unauth1 = await request(app).post('/api/v1/ai/tutor/reply').send(payload);
    expect(unauth1.status).toBe(401);
    const unauth2 = await request(app).post('/ai/tutor/reply').send(payload);
    expect(unauth2.status).toBe(401);
    const unauth3 = await request(app).post('/api/v1/ai/tutor/reply').send(payload);
    expect(unauth3.status).toBe(429);
    expect(unauth3.body.error.code).toBe('RATE_LIMITED');
  });
});

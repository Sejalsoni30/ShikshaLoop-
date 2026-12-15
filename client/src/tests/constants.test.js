import { describe, expect, it } from 'vitest';
import { getSubjectsForClass, pickLocalized } from '../config/constants.js';
import { cleanEnv } from '../config/firebase.js';
import { resolveApiBaseUrl } from '../services/apiClient.js';

describe('Client Curriculum & Localization Helpers', () => {
  it('returns correct West Bengal subjects for WBBSE middle, secondary, and WBCHSE higher secondary', () => {
    expect(getSubjectsForClass(6)).toContain('Science & Environment');
    expect(getSubjectsForClass(10)).toContain('Physical Science');
    expect(getSubjectsForClass(12)).toContain('Physics');
  });

  it('picks localized strings with safe fallback', () => {
    const val = { en: 'Mathematics', bn: 'গণিত' };
    expect(pickLocalized(val, 'bn')).toBe('গণিত');
    expect(pickLocalized(val, 'en')).toBe('Mathematics');
    expect(pickLocalized({ en: 'Only English' }, 'bn')).toBe('Only English');
  });

  it('strips accidental trailing tabs/newlines from pasted environment variables', () => {
    expect(cleanEnv('shikshaloop-e052d.firebaseapp.com\t\n')).toBe(
      'shikshaloop-e052d.firebaseapp.com'
    );
    expect(cleanEnv(undefined)).toBe('');
  });

  it('normalizes VITE_API_BASE_URL against literal placeholder, missing protocol, or bare origin', () => {
    expect(resolveApiBaseUrl('VITE_API_BASE_URL')).toBe('/api/v1');
    expect(resolveApiBaseUrl('api.example.com/api/v1/')).toBe('https://api.example.com/api/v1');
    expect(resolveApiBaseUrl('https://shikshaloop.onrender.com')).toBe(
      'https://shikshaloop.onrender.com/api/v1'
    );
    expect(resolveApiBaseUrl('https://shikshaloop.onrender.com/')).toBe(
      'https://shikshaloop.onrender.com/api/v1'
    );
    expect(resolveApiBaseUrl('https://api.example.com/api/v1/')).toBe(
      'https://api.example.com/api/v1'
    );
  });
});

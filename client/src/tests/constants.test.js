import { describe, expect, it } from 'vitest';
import { getSubjectsForClass, pickLocalized } from '../config/constants.js';
import { cleanEnv } from '../config/firebase.js';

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
});

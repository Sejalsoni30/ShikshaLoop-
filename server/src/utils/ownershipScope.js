import { ForbiddenError } from './appError.js';

/**
 * Enforces student data isolation on query filters.
 */
export function scopeByStudent(authenticatedUserId, filter = {}) {
  if (!authenticatedUserId) {
    throw new ForbiddenError('Authenticated student context required');
  }
  const normalizedUserId = String(authenticatedUserId);

  if (
    filter.studentId !== undefined &&
    String(filter.studentId) !== normalizedUserId
  ) {
    throw new ForbiddenError('Cross-student data access is strictly prohibited');
  }

  return {
    ...filter,
    studentId: normalizedUserId
  };
}

export function assertNoForeignStudentId(req) {
  const authId = String(req.user?.userId || '');
  const candidate = req.params?.studentId || req.query?.studentId || req.body?.studentId;
  if (candidate && String(candidate) !== authId) {
    throw new ForbiddenError('Students cannot access or modify another student’s data');
  }
}

/**
 * Returns IST calendar day key (YYYY-MM-DD) for spaced-repetition & streak calculation.
 */
export function toIstDayKey(date = new Date()) {
  const d = new Date(date);
  const istMs = d.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

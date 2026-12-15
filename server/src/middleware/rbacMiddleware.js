import { ForbiddenError, UnauthorizedError } from '../utils/appError.js';
import { assertNoForeignStudentId } from '../utils/ownershipScope.js';

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError(`Role '${req.user.role}' is not permitted for this resource`));
    }
    return next();
  };
}

export function enforceStudentIsolation(req, _res, next) {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    assertNoForeignStudentId(req);
    next();
  } catch (err) {
    next(err);
  }
}

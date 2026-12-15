import { UnauthorizedError } from '../utils/appError.js';
import { verifyFirebaseIdToken } from '../utils/firebaseTokenVerifier.js';

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or malformed authorization header');
    }

    const idToken = header.slice(7).trim();
    const verified = await verifyFirebaseIdToken(idToken);
    req.user = {
      uid: verified.uid,
      userId: verified.uid,
      email: verified.email,
      provider: verified.provider
    };
    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return next(err);
    }
    return next(new UnauthorizedError('Invalid or expired Firebase ID token'));
  }
}

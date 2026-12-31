import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/http.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'tyretrack-dev-jwt-secret-change-in-production';
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role || 'owner',
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return next(new ApiError(401, 'Authentication required. Please sign in.'));
  }

  try {
    const payload = jwt.verify(match[1], getJwtSecret());
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role || 'owner',
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Your session has expired. Please sign in again.'));
    }
    return next(new ApiError(401, 'Invalid authentication token.'));
  }
}

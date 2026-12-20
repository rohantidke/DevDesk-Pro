import jwt from 'jsonwebtoken';
import { ApiError } from './ApiError.js';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || !secret.trim()) {
    throw ApiError.internal('JWT_SECRET is not configured.');
  }

  return secret;
};

/**
 * Sign a JWT access token containing only non-sensitive subject and role claims.
 */
export const signAccessToken = (user) => {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '1d';

  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    secret,
    { expiresIn },
  );
};

/**
 * Verify a JWT access token signature and expiration.
 */
export const verifyAccessToken = (token) => {
  const secret = getJwtSecret();

  try {
    return jwt.verify(token, secret);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Authentication token has expired.');
    }

    throw ApiError.unauthorized('Invalid authentication token.');
  }
};

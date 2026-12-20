import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Extract a Bearer token from the Authorization header.
 */
const extractBearerToken = (authorizationHeader) => {
  if (!authorizationHeader || typeof authorizationHeader !== 'string') {
    return null;
  }

  const parts = authorizationHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }

  return parts[1];
};

/**
 * Authenticate requests using a JWT Bearer token and attach the safe user profile to req.user.
 */
export const authenticate = async (req, _res, next) => {
  try {
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      throw ApiError.unauthorized('Authentication token is required.');
    }

    const payload = verifyAccessToken(token);

    if (!payload?.sub) {
      throw ApiError.unauthorized('Invalid authentication token.');
    }

    const user = await User.findById(payload.sub);

    if (!user) {
      throw ApiError.unauthorized('Authenticated user no longer exists.');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('Account is deactivated. Please contact an administrator.');
    }

    req.user = typeof user.toJSON === 'function' ? user.toJSON() : user;
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Restrict route access to users possessing one of the specified roles.
 */
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized('Authentication required.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      ApiError.forbidden('You do not have permission to perform this action.'),
    );
  }

  return next();
};

import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../utils/constants.js';
import { signAccessToken } from '../utils/jwt.js';

const toSafeUser = (user) => (typeof user.toJSON === 'function' ? user.toJSON() : user);

/**
 * Register a new employee account.
 * Always forces role to `employee` and `isActive` to `true` to prevent privilege escalation.
 */
export const registerUser = async ({ name, email, password, department }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail }).lean();
  if (existingUser) {
    throw ApiError.conflict('An account with this email already exists.');
  }

  let user;
  try {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      department: department?.trim() || 'General',
      role: ROLES.EMPLOYEE,
      isActive: true,
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('An account with this email already exists.');
    }
    throw error;
  }

  const token = signAccessToken(user);

  return {
    token,
    user: toSafeUser(user),
  };
};

/**
 * Authenticate a user by email and password and return a signed JWT and safe profile.
 */
export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Account is deactivated. Please contact an administrator.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signAccessToken(user);

  return {
    token,
    user: toSafeUser(user),
  };
};

/**
 * Fetch the safe profile for an authenticated user ID.
 */
export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Account is deactivated. Please contact an administrator.');
  }

  return toSafeUser(user);
};

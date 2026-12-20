import { getCurrentUser, loginUser, registerUser } from '../services/auth.service.js';
import { sendResponse } from '../utils/apiResponse.js';

/**
 * POST /api/v1/auth/register
 */
export const register = async (req, res) => {
  const result = await registerUser(req.body);

  return sendResponse(res, {
    statusCode: 201,
    message: 'Registration successful.',
    data: result,
  });
};

/**
 * POST /api/v1/auth/login
 */
export const login = async (req, res) => {
  const result = await loginUser(req.body);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Login successful.',
    data: result,
  });
};

/**
 * GET /api/v1/auth/me
 */
export const getMe = async (req, res) => {
  const user = await getCurrentUser(req.user._id);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Current user fetched successfully.',
    data: { user },
  });
};

/**
 * POST /api/v1/auth/logout
 * Stateless JWT logout: the server does not maintain a token revocation list,
 * so clients must discard the token locally. The token remains valid until expiry.
 */
export const logout = async (_req, res) => {
  return sendResponse(res, {
    statusCode: 200,
    message:
      'Logout acknowledged. Because authentication uses stateless JWTs without server-side revocation, please discard the token on the client; it remains valid until it expires.',
    data: null,
  });
};

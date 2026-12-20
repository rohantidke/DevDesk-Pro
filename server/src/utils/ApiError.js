/**
 * Operational HTTP error for controlled API error responses.
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.isOperational = true;

    if (errors !== undefined) {
      this.errors = errors;
    }

    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message = 'Bad request.', errors) {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'Authentication required.') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'You do not have permission to perform this action.') {
    return new ApiError(403, message);
  }

  static notFound(message = 'Resource not found.') {
    return new ApiError(404, message);
  }

  static conflict(message = 'Resource conflict.') {
    return new ApiError(409, message);
  }

  static internal(message = 'Internal server error.') {
    return new ApiError(500, message);
  }
}

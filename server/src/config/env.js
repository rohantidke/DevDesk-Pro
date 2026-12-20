/**
 * Validate required runtime environment variables at server startup.
 * Never logs secret values.
 */
export const validateEnv = () => {
  const errors = [];

  if (!process.env.MONGO_URI || !process.env.MONGO_URI.trim()) {
    errors.push('MONGO_URI is required.');
  }

  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    errors.push('JWT_SECRET is required.');
  } else if (process.env.NODE_ENV === 'production' && jwtSecret.length < 32) {
    console.warn('Security warning: JWT_SECRET is shorter than 32 characters in production.');
  }

  if (process.env.PORT !== undefined && process.env.PORT !== '') {
    const port = Number(process.env.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push('PORT must be an integer between 1 and 65535.');
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration: ${errors.join(' ')}`);
  }
};

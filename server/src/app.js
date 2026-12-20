import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/auth.routes.js';
import commentsRoutes from './routes/comment.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import healthRoutes from './routes/health.routes.js';
import incidentRoutes from './routes/incident.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import slaRoutes from './routes/sla.routes.js';
import userRoutes from './routes/user.routes.js';

const app = express();

// Trust first reverse proxy in production (e.g., Render) for accurate IP rate limiting and secure cookies
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet());

// Correlation / Request ID for log traceability
const REQUEST_ID_REGEX = /^[A-Za-z0-9._-]{1,64}$/;
app.use((req, res, next) => {
  const incomingId = req.headers['x-request-id'];
  const requestId =
    typeof incomingId === 'string' && REQUEST_ID_REGEX.test(incomingId)
      ? incomingId
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
});

// CORS configuration (read dynamically so dotenv/test overrides apply)
app.use(
  cors({
    origin(origin, callback) {
      const configuredOrigins = process.env.CLIENT_URL;
      const defaultOrigins =
        process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173'];

      const allowedOrigins = configuredOrigins
        ? configuredOrigins
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : defaultOrigins;

      // Allow requests with no Origin header (e.g., curl, Supertest, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  }),
);

// Request body parsing
app.use(express.json({ limit: '1mb' }));

// HTTP request logging (skip during automated tests)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Rate limiter for API routes (strict in production, generous in local dev/testing for React StrictMode)
const isProduction = process.env.NODE_ENV === 'production';
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: isProduction ? 100 : 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path === '/v1/health' || req.path.startsWith('/v1/health/'),
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again later.',
  },
});

app.use('/api', apiLimiter);

// Routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/incidents', incidentRoutes);
app.use('/api/v1/comments', commentsRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/sla', slaRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// 404 Not Found handler (Express 5 compatible: no bare '*' wildcard)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized error handler
app.use((err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Handle invalid JSON payloads from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload.',
    });
  }

  // Handle invalid MongoDB ObjectId casts
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format.',
    });
  }

  // Handle MongoDB duplicate key errors safely
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.',
    });
  }

  const rawStatus = Number(err.statusCode || err.status);
  const statusCode =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
      ? rawStatus
      : 500;
  const isDevelopment = process.env.NODE_ENV === 'development';

  if (statusCode >= 500) {
    console.error(`[${_req.requestId || 'unknown'}] Unhandled error:`, err.message);
  }

  const message =
    statusCode >= 500 && !isDevelopment
      ? 'Internal server error.'
      : err.message || 'Internal server error.';

  return res.status(statusCode).json({
    success: false,
    message,
    ...(_req.requestId ? { requestId: _req.requestId } : {}),
    ...(Array.isArray(err.errors) && err.errors.length > 0 ? { errors: err.errors } : {}),
    ...(isDevelopment && statusCode >= 500 && err.stack ? { stack: err.stack } : {}),
  });
});

export default app;

import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

/**
 * @route   GET /api/v1/health
 * @desc    Check API liveness (does not require DB)
 * @access  Public
 */
router.get('/', (_req, res) => {
  res.status(200).json({
    name: 'DevDesk Pro API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

/**
 * @route   GET /api/v1/health/ready
 * @desc    Check API + MongoDB readiness (no credentials or hostnames exposed)
 * @access  Public
 */
router.get('/ready', (_req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  res.status(isDbConnected ? 200 : 503).json({
    success: isDbConnected,
    status: isDbConnected ? 'ready' : 'unavailable',
    database: isDbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

export default router;

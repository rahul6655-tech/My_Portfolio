const express = require('express');
const mongoose = require('mongoose');
const cache = require('../utils/cache');
const jobQueue = require('../utils/jobQueue');
const { getMetricsSnapshot } = require('../middleware/metrics');

const router = express.Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (_req, res) => {
  res.json({
    service: 'Rahul Patel Portfolio API',
    status: 'ok',
    stack: 'Node.js + Express + MongoDB (Mongoose)',
  });
});

// Liveness probe (process is alive)
router.get('/api/health/live', (_req, res) => {
  res.json({
    status: 'alive',
    service: 'portfolio-backend',
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

// Readiness probe (checks MongoDB state, cache backend, queue, and latency summary)
function readinessHandler(_req, res) {
  const readyState = mongoose.connection.readyState;
  const dbReady = readyState === 1;
  const metrics = getMetricsSnapshot();
  const payload = {
    status: dbReady ? 'ok' : 'degraded',
    service: 'portfolio-backend',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    checks: {
      mongodb: DB_STATES[readyState] || 'unknown',
      cache: cache.getStats().backend,
      queueActive: jobQueue.getStats().active,
    },
    latency: {
      p50Ms: metrics.latency.p50Ms,
      p95Ms: metrics.latency.p95Ms,
    },
    memoryMb: metrics.memoryMb,
  };
  return res.status(dbReady ? 200 : 503).json(payload);
}

router.get('/api/health', readinessHandler);
router.get('/api/health/ready', readinessHandler);

module.exports = router;

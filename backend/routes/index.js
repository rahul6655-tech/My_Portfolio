const express = require('express');
const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    service: 'Rahul Patel Portfolio API',
    status: 'ok',
    stack: 'Node.js + Express (express-generator structure) + MongoDB (Mongoose)',
  });
});

router.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'portfolio-backend' });
});

module.exports = router;

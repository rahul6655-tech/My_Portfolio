/**
 * Lightweight local concurrency load test script (zero extra dependencies).
 * Targets ONLY a local URL (default: ephemeral test server on 127.0.0.1).
 * Usage: node backend/scripts/load-test.js [url] [requests] [concurrency]
 */
const http = require('node:http');
const https = require('node:https');

const { computePercentile } = require('../middleware/metrics');

async function hit(url) {
  const client = url.startsWith('https:') ? https : http;
  const start = process.hrtime.bigint();
  return new Promise((resolve) => {
    const req = client.get(url, { timeout: 10000 }, (res) => {
      res.resume();
      res.on('end', () => {
        const ms = Number(process.hrtime.bigint() - start) / 1e6;
        resolve({ status: res.statusCode, ms, ok: res.statusCode >= 200 && res.statusCode < 400 });
      });
    });
    req.on('error', () => {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      resolve({ status: 0, ms, ok: false });
    });
    req.on('timeout', () => {
      req.destroy();
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      resolve({ status: 408, ms, ok: false });
    });
  });
}

async function runLoadTest({ url, totalRequests = 150, concurrency = 15 }) {
  const parsed = new URL(url);
  if (!['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new Error('Load test is restricted to localhost / 127.0.0.1 targets.');
  }

  let completed = 0;
  let errors = 0;
  const latencies = [];
  const statusMap = {};
  const started = Date.now();

  async function worker() {
    while (completed < totalRequests) {
      completed += 1;
      const result = await hit(url);
      latencies.push(result.ms);
      statusMap[result.status] = (statusMap[result.status] || 0) + 1;
      if (!result.ok) errors += 1;
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, totalRequests) }, () => worker()));
  const elapsedSec = Math.max(0.001, (Date.now() - started) / 1000);
  const summary = {
    url,
    totalRequests: latencies.length,
    concurrency,
    elapsedSeconds: Number(elapsedSec.toFixed(2)),
    rps: Number((latencies.length / elapsedSec).toFixed(1)),
    errorCount: errors,
    errorRatePercent: Number(((errors / Math.max(1, latencies.length)) * 100).toFixed(2)),
    p50Ms: computePercentile(latencies, 50),
    p95Ms: computePercentile(latencies, 95),
    p99Ms: computePercentile(latencies, 99),
    statusCodes: statusMap,
  };
  return summary;
}

if (require.main === module) {
  const targetUrl = process.argv[2] || 'http://127.0.0.1:5000/api/health/live';
  const total = Number(process.argv[3]) || 150;
  const conc = Number(process.argv[4]) || 15;
  runLoadTest({ url: targetUrl, totalRequests: total, concurrency: conc })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error('[load-test] Error:', err.message);
      process.exit(1);
    });
}

module.exports = { runLoadTest };

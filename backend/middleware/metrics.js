const MAX_SAMPLES = 1000;

let samples = [];
let totalRequests = 0;
let statusCounts = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
const routeBuckets = new Map();
const startedAt = Date.now();

function computePercentile(values, percentile) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((percentile / 100) * sorted.length) - 1;
  const idx = Math.max(0, Math.min(sorted.length - 1, rank));
  return Number(sorted[idx].toFixed(2));
}

function normalizeRouteKey(req) {
  const raw = req.route?.path ? `${req.baseUrl || ''}${req.route.path}` : req.path || '/';
  return `${req.method} ${raw.replace(/[0-9a-f]{24}/gi, ':id')}`;
}

function metricsMiddleware(req, res, next) {
  const startNs = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    totalRequests += 1;

    const status = res.statusCode || 200;
    if (status >= 500) statusCounts['5xx'] += 1;
    else if (status >= 400) statusCounts['4xx'] += 1;
    else if (status >= 300) statusCounts['3xx'] += 1;
    else statusCounts['2xx'] += 1;

    samples.push(durationMs);
    if (samples.length > MAX_SAMPLES) samples.shift();

    const key = normalizeRouteKey(req);
    let bucket = routeBuckets.get(key);
    if (!bucket) {
      if (routeBuckets.size > 100) {
        const firstKey = routeBuckets.keys().next().value;
        routeBuckets.delete(firstKey);
      }
      bucket = { count: 0, errors: 0, durations: [] };
      routeBuckets.set(key, bucket);
    }
    bucket.count += 1;
    if (status >= 500) bucket.errors += 1;
    bucket.durations.push(durationMs);
    if (bucket.durations.length > 200) bucket.durations.shift();
  });
  next();
}

function getMetricsSnapshot() {
  const uptimeSeconds = Math.floor((Date.now() - startedAt) / 1000);
  const errorRate = totalRequests > 0 ? Number(((statusCounts['5xx'] / totalRequests) * 100).toFixed(2)) : 0;

  const topRoutes = Array.from(routeBuckets.entries())
    .map(([route, b]) => ({
      route,
      count: b.count,
      errors: b.errors,
      p50Ms: computePercentile(b.durations, 50),
      p95Ms: computePercentile(b.durations, 95),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    uptimeSeconds,
    totalRequests,
    statusCounts: { ...statusCounts },
    errorRatePercent: errorRate,
    latency: {
      sampleSize: samples.length,
      p50Ms: computePercentile(samples, 50),
      p95Ms: computePercentile(samples, 95),
      p99Ms: computePercentile(samples, 99),
    },
    memoryMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1)),
    topRoutes,
  };
}

function resetMetrics() {
  samples = [];
  totalRequests = 0;
  statusCounts = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
  routeBuckets.clear();
}

module.exports = {
  computePercentile,
  metricsMiddleware,
  getMetricsSnapshot,
  resetMetrics,
};

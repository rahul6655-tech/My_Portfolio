const crypto = require('node:crypto');
const logger = require('./logger');

const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;

function parseOrCreateTrace(incomingHeader) {
  const match = String(incomingHeader || '').trim().match(TRACEPARENT_RE);
  const traceId = match ? match[1].toLowerCase() : crypto.randomBytes(16).toString('hex');
  const flags = match ? match[3].toLowerCase() : '01';
  const spanId = crypto.randomBytes(8).toString('hex');
  return {
    traceId,
    spanId,
    parentSpanId: match ? match[2].toLowerCase() : null,
    traceparent: `00-${traceId}-${spanId}-${flags}`,
  };
}

function tracingMiddleware(req, res, next) {
  const incomingReqId = String(req.headers['x-request-id'] || '').trim();
  const safeReqId = /^[a-zA-Z0-9_-]{8,64}$/.test(incomingReqId)
    ? incomingReqId
    : crypto.randomUUID();

  const trace = parseOrCreateTrace(req.headers.traceparent);
  req.requestId = safeReqId;
  req.trace = trace;

  res.setHeader('X-Request-Id', safeReqId);
  res.setHeader('traceparent', trace.traceparent);
  next();
}

function initOpenTelemetry() {
  if (!process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    return { enabled: false, mode: 'w3c-trace-correlation' };
  }
  try {
    // Dynamically loads OpenTelemetry SDK only when installed & configured in production
    const { NodeSDK } = require('@opentelemetry/sdk-node');
    const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
    const sdk = new NodeSDK({
      serviceName: process.env.OTEL_SERVICE_NAME || 'portfolio-backend',
      instrumentations: [getNodeAutoInstrumentations()],
    });
    sdk.start();
    logger.info('OpenTelemetry SDK started', { endpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT });
    return { enabled: true, mode: 'otel-sdk', sdk };
  } catch (err) {
    logger.warn('OTEL_EXPORTER_OTLP_ENDPOINT set but @opentelemetry/sdk-node is not installed; using W3C correlation headers', {
      err: err.message,
    });
    return { enabled: false, mode: 'w3c-trace-correlation' };
  }
}

module.exports = {
  parseOrCreateTrace,
  tracingMiddleware,
  initOpenTelemetry,
};

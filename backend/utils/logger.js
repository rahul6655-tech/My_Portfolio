const SENSITIVE_KEY_RE =
  /password|secret|token|authorization|cookie|otp|apikey|api_key|pass|hash|credential|set-cookie/i;

function redactSensitive(value, depth = 0) {
  if (depth > 6 || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => redactSensitive(item, depth + 1));
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      ...(process.env.NODE_ENV !== 'production' ? { stack: value.stack } : {}),
    };
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitive(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

function writeLog(level, msg, meta = {}) {
  if (level === 'debug' && process.env.LOG_LEVEL !== 'debug') return;
  if (process.env.NODE_ENV === 'test' && process.env.LOG_LEVEL !== 'debug') return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'portfolio-backend',
    msg: String(msg || ''),
    ...redactSensitive(meta),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

const logger = {
  debug: (msg, meta) => writeLog('debug', msg, meta),
  info: (msg, meta) => writeLog('info', msg, meta),
  warn: (msg, meta) => writeLog('warn', msg, meta),
  error: (msg, meta) => writeLog('error', msg, meta),
  redactSensitive,
};

module.exports = logger;
module.exports.redactSensitive = redactSensitive;

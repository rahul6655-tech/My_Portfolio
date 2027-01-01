class CircuitOpenError extends Error {
  constructor(name) {
    super(`Circuit breaker "${name}" is OPEN`);
    this.name = 'CircuitOpenError';
    this.status = 503;
  }
}

class CircuitBreaker {
  constructor({ name = 'default', failureThreshold = 3, resetTimeoutMs = 30000 } = {}) {
    this.name = name;
    this.failureThreshold = failureThreshold;
    this.resetTimeoutMs = resetTimeoutMs;
    this.state = 'CLOSED';
    this.failures = 0;
    this.openedAt = 0;
    this.totalCalls = 0;
    this.totalFailures = 0;
    this.totalFallbacks = 0;
    this.totalShortCircuits = 0;
  }

  _canAttempt() {
    if (this.state === 'CLOSED') return true;
    if (this.state === 'OPEN' && Date.now() - this.openedAt >= this.resetTimeoutMs) {
      this.state = 'HALF_OPEN';
      return true;
    }
    return this.state === 'HALF_OPEN';
  }

  _onSuccess() {
    this.failures = 0;
    this.state = 'CLOSED';
    this.openedAt = 0;
  }

  _onFailure() {
    this.failures += 1;
    this.totalFailures += 1;
    if (this.state === 'HALF_OPEN' || this.failures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.openedAt = Date.now();
    }
  }

  async execute(fn, fallback) {
    this.totalCalls += 1;
    if (!this._canAttempt()) {
      this.totalShortCircuits += 1;
      if (typeof fallback === 'function') {
        this.totalFallbacks += 1;
        return fallback(new CircuitOpenError(this.name));
      }
      throw new CircuitOpenError(this.name);
    }

    try {
      const result = await fn();
      this._onSuccess();
      return result;
    } catch (err) {
      this._onFailure();
      if (typeof fallback === 'function') {
        this.totalFallbacks += 1;
        return fallback(err);
      }
      throw err;
    }
  }

  getStats() {
    return {
      name: this.name,
      state: this.state,
      failures: this.failures,
      totalCalls: this.totalCalls,
      totalFailures: this.totalFailures,
      totalFallbacks: this.totalFallbacks,
      totalShortCircuits: this.totalShortCircuits,
    };
  }
}

module.exports = { CircuitBreaker, CircuitOpenError };

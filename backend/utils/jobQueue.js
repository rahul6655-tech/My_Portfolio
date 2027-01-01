const crypto = require('node:crypto');
const logger = require('./logger');

class JobQueue {
  constructor({ name = 'background', concurrency = 2, maxRetries = 3, baseDelayMs = 250 } = {}) {
    this.name = name;
    this.concurrency = concurrency;
    this.maxRetries = maxRetries;
    this.baseDelayMs = baseDelayMs;
    this.pending = [];
    this.active = 0;
    this.retrying = 0;
    this.completed = 0;
    this.failed = 0;
    this.deadLetters = [];
    this._drainResolvers = [];
  }

  enqueue(type, payload, handler) {
    const job = {
      id: crypto.randomUUID(),
      type,
      payload,
      handler,
      attempts: 0,
      createdAt: Date.now(),
    };
    this.pending.push(job);
    setImmediate(() => this._processNext());
    return { id: job.id, status: 'queued' };
  }

  _checkDrained() {
    if (
      this.pending.length === 0 &&
      this.active === 0 &&
      this.retrying === 0 &&
      this._drainResolvers.length > 0
    ) {
      const resolvers = this._drainResolvers.splice(0, this._drainResolvers.length);
      resolvers.forEach((resolve) => resolve());
    }
  }

  async _processNext() {
    if (this.active >= this.concurrency || this.pending.length === 0) {
      this._checkDrained();
      return;
    }

    const job = this.pending.shift();
    this.active += 1;
    job.attempts += 1;

    try {
      await job.handler(job.payload, job);
      this.completed += 1;
    } catch (err) {
      this.failed += 1;
      if (job.attempts < this.maxRetries) {
        const delay = this.baseDelayMs * 2 ** (job.attempts - 1);
        this.retrying += 1;
        logger.warn('Job failed, retrying', {
          queue: this.name,
          jobId: job.id,
          type: job.type,
          attempt: job.attempts,
          retryInMs: delay,
          err: err.message,
        });
        setTimeout(() => {
          this.retrying -= 1;
          this.pending.push(job);
          this._processNext();
        }, delay).unref?.();
      } else {
        logger.error('Job moved to dead-letter list', {
          queue: this.name,
          jobId: job.id,
          type: job.type,
          attempts: job.attempts,
          err: err.message,
        });
        this.deadLetters.push({
          id: job.id,
          type: job.type,
          attempts: job.attempts,
          error: err.message,
          failedAt: new Date().toISOString(),
        });
        if (this.deadLetters.length > 100) this.deadLetters.shift();
      }
    } finally {
      this.active -= 1;
      if (this.pending.length > 0) {
        setImmediate(() => this._processNext());
      } else {
        this._checkDrained();
      }
    }
  }

  drain() {
    if (this.pending.length === 0 && this.active === 0 && this.retrying === 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this._drainResolvers.push(resolve);
    });
  }

  getStats() {
    return {
      name: this.name,
      queued: this.pending.length,
      active: this.active,
      retrying: this.retrying,
      completed: this.completed,
      failed: this.failed,
      deadLetterCount: this.deadLetters.length,
      recentDeadLetters: this.deadLetters.slice(-5),
    };
  }
}

const defaultQueue = new JobQueue({
  name: 'portfolio-email-queue',
  concurrency: 2,
  maxRetries: 3,
  baseDelayMs: 500,
});

module.exports = defaultQueue;
module.exports.JobQueue = JobQueue;

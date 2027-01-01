const { CircuitBreaker } = require('./circuitBreaker');
const logger = require('./logger');

function createCache({ maxEntries = 200, defaultTtlSec = 60 } = {}) {
  const memory = new Map();
  const breaker = new CircuitBreaker({
    name: 'redis-cache',
    failureThreshold: 3,
    resetTimeoutMs: 30000,
  });

  let redisClient = null;
  let redisConnected = false;
  let hits = 0;
  let misses = 0;

  function pruneIfNeeded() {
    while (memory.size > maxEntries) {
      const oldestKey = memory.keys().next().value;
      memory.delete(oldestKey);
    }
  }

  function memGet(key) {
    const entry = memory.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      memory.delete(key);
      return null;
    }
    // Refresh LRU position
    memory.delete(key);
    memory.set(key, entry);
    return entry.value;
  }

  function memSet(key, value, ttlSec = defaultTtlSec) {
    if (memory.has(key)) memory.delete(key);
    memory.set(key, {
      value,
      expiresAt: Date.now() + Math.max(1, ttlSec * 1000),
    });
    pruneIfNeeded();
  }

  function memDelByPrefix(prefix) {
    for (const k of memory.keys()) {
      if (k.startsWith(prefix)) memory.delete(k);
    }
  }

  async function connectRedisIfConfigured() {
    const url = process.env.REDIS_URL;
    if (!url || redisClient) return false;
    try {
      const { createClient } = require('redis');
      const client = createClient({
        url,
        socket: {
          connectTimeout: 4000,
          reconnectStrategy: (retries) => (retries > 5 ? false : Math.min(retries * 200, 2000)),
        },
      });
      client.on('error', (err) => {
        redisConnected = false;
        logger.warn('Redis error, using in-memory fallback', { err: err.message });
      });
      client.on('ready', () => {
        redisConnected = true;
        logger.info('Redis cache connected');
      });
      await client.connect();
      redisClient = client;
      redisConnected = true;
      return true;
    } catch (err) {
      logger.warn('Redis unavailable, continuing with bounded LRU memory cache', { err: err.message });
      redisClient = null;
      redisConnected = false;
      return false;
    }
  }

  async function disconnect() {
    if (redisClient) {
      await redisClient.quit().catch(() => {});
      redisClient = null;
      redisConnected = false;
    }
  }

  async function get(key) {
    if (redisClient && redisConnected) {
      const raw = await breaker.execute(
        () => redisClient.get(key),
        () => null,
      );
      if (raw !== null && raw !== undefined) {
        hits += 1;
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
    }
    const local = memGet(key);
    if (local !== null) {
      hits += 1;
      return local;
    }
    misses += 1;
    return null;
  }

  async function set(key, value, ttlSec = defaultTtlSec) {
    memSet(key, value, ttlSec);
    if (redisClient && redisConnected) {
      const serialized = JSON.stringify(value);
      const safeTtl = Math.max(1, Math.round(ttlSec));
      await breaker.execute(
        () => redisClient.set(key, serialized, { EX: safeTtl }),
        () => null,
      );
    }
  }

  async function del(key) {
    memory.delete(key);
    if (redisClient && redisConnected) {
      await breaker.execute(
        () => redisClient.del(key),
        () => null,
      );
    }
  }

  async function delByPrefix(prefix) {
    memDelByPrefix(prefix);
    if (redisClient && redisConnected) {
      await breaker.execute(async () => {
        const keys = [];
        for await (const k of redisClient.scanIterator({ MATCH: `${prefix}*`, COUNT: 100 })) {
          keys.push(k);
        }
        if (keys.length > 0) await redisClient.del(keys);
      }, () => null);
    }
  }

  async function clear() {
    memory.clear();
    if (redisClient && redisConnected) {
      await breaker.execute(() => redisClient.flushDb(), () => null);
    }
  }

  function getStats() {
    return {
      backend: redisConnected ? 'redis+memory' : 'memory-lru',
      redisConnected,
      entries: memory.size,
      maxEntries,
      hits,
      misses,
      hitRate: hits + misses > 0 ? Number(((hits / (hits + misses)) * 100).toFixed(1)) : 0,
      circuitBreaker: breaker.getStats(),
    };
  }

  return {
    get,
    set,
    del,
    delByPrefix,
    clear,
    getStats,
    connectRedisIfConfigured,
    disconnect,
  };
}

const appCache = createCache({
  maxEntries: Number(process.env.CACHE_MAX_ENTRIES) || 200,
  defaultTtlSec: Number(process.env.CACHE_TTL_SECONDS) || 60,
});

module.exports = appCache;
module.exports.createCache = createCache;

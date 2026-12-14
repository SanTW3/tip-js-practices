import { randomUUID } from 'node:crypto';

const LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const SENSITIVE_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function redact(value, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redact(item, seen));
  }

  const out = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redact(val, seen);
    }
  }
  return out;
}

export function createLogger({
  level = 'info',
  output = (line) => process.stdout.write(line),
  clock = () => new Date().toISOString(),
} = {}) {
  if (!Object.hasOwn(LEVELS, level)) {
    throw new Error(`Неизвестный уровень логирования: ${level}.`);
  }
  const threshold = LEVELS[level];

  function write(msgLevel, event, meta = {}) {
    if (LEVELS[msgLevel] < threshold) {
      return;
    }
    const safeMeta = meta && typeof meta === 'object' ? redact(meta) : {};
    const record = {
      timestamp: clock(),
      level: msgLevel,
      event,
      ...safeMeta,
    };
    output(`${JSON.stringify(record)}\n`);
  }

  return {
    debug: (event, meta) => write('debug', event, meta),
    info: (event, meta) => write('info', event, meta),
    warn: (event, meta) => write('warn', event, meta),
    error: (event, meta) => write('error', event, meta),
  };
}

export function requestLogger({
  logger,
  createRequestId = () => randomUUID(),
  clock = () => performance.now(),
  slowThresholdMs = 500,
} = {}) {
  if (!logger || typeof logger.info !== 'function') {
    throw new TypeError('Для requestLogger требуется logger.');
  }
  return (req, res, next) => {
    const requestId = createRequestId();
    res.set('X-Request-Id', requestId);
    const startedAt = clock();

    res.on('finish', () => {
      const durationMs = Math.round((clock() - startedAt) * 100) / 100;
      const rawUrl = req.originalUrl || req.url || '/';
      const path = rawUrl.split('?')[0];
      const payload = {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs,
      };
      logger.info('http_request', payload);

      if (
        typeof slowThresholdMs === 'number' &&
        durationMs >= slowThresholdMs &&
        typeof logger.warn === 'function'
      ) {
        logger.warn('slow_request', {
          ...payload,
          thresholdMs: slowThresholdMs,
        });
      }
    });

    next();
  };
}

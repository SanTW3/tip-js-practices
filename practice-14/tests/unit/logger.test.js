import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { createLogger, requestLogger } from '../../src/logger.js';
import { request, startServer } from '../support/http.js';

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const lines = [];
  const logger = createLogger({
    level: 'info',
    output: (line) => lines.push(line),
    clock: () => '2026-12-14T00:00:00.000Z',
  });
  logger.info('server_started', { port: 5505 });
  assert.equal(lines.length, 1);
  assert.ok(lines[0].endsWith('\n'));
  const parsed = JSON.parse(lines[0]);
  assert.deepEqual(parsed, {
    timestamp: '2026-12-14T00:00:00.000Z',
    level: 'info',
    event: 'server_started',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const lines = [];
  const logger = createLogger({
    level: 'warn',
    output: (line) => lines.push(JSON.parse(line)),
  });
  logger.debug('dbg', {});
  logger.info('inf', {});
  logger.warn('wrn', { ok: true });
  logger.error('err', { fail: true });
  assert.deepEqual(
    lines.map((entry) => entry.level),
    ['warn', 'error'],
  );
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const lines = [];
  const logger = createLogger({
    level: 'info',
    output: (line) => lines.push(JSON.parse(line)),
  });
  logger.info('auth_attempt', {
    password: 'secret',
    Authorization: 'Bearer token',
    nested: {
      Cookie: 'sid=123',
      connectionString: 'postgresql://user:pass@localhost/db',
      safe: 'visible',
    },
  });
  assert.equal(lines[0].password, '[REDACTED]');
  assert.equal(lines[0].Authorization, '[REDACTED]');
  assert.equal(lines[0].nested.Cookie, '[REDACTED]');
  assert.equal(lines[0].nested.connectionString, '[REDACTED]');
  assert.equal(lines[0].nested.safe, 'visible');
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', async () => {
  const lines = [];
  const logger = createLogger({
    output: (line) => lines.push(JSON.parse(line)),
    clock: () => '2026-12-14T00:00:00.000Z',
  });
  let tick = 100;
  const app = express();
  app.use(
    requestLogger({
      logger,
      createRequestId: () => 'req-123',
      clock: () => {
        tick += 5.5;
        return tick;
      },
      slowThresholdMs: 500,
    }),
  );
  app.get('/api/tasks', (req, res) => res.status(200).json({ ok: true }));

  const running = await startServer(app);
  try {
    const res = await request(running.origin, '/api/tasks?q=secret');
    assert.equal(res.response.headers.get('x-request-id'), 'req-123');
    assert.equal(lines.length, 1);
    assert.equal(lines[0].event, 'http_request');
    assert.equal(lines[0].requestId, 'req-123');
    assert.equal(lines[0].method, 'GET');
    assert.equal(lines[0].path, '/api/tasks');
    assert.equal(lines[0].status, 200);
    assert.equal(lines[0].durationMs, 5.5);
  } finally {
    await running.close();
  }
});

test('вариант 5: медленные запросы записываются отдельным событием уровня warn с настраиваемым порогом', async () => {
  const lines = [];
  const logger = createLogger({
    level: 'info',
    output: (line) => lines.push(JSON.parse(line)),
    clock: () => '2026-12-14T00:00:00.000Z',
  });
  let tick = 0;
  const app = express();
  app.use(
    requestLogger({
      logger,
      createRequestId: () => 'req-slow',
      clock: () => {
        tick += 120;
        return tick;
      },
      slowThresholdMs: 100,
    }),
  );
  app.get('/api/tasks', (req, res) => res.status(200).json({ ok: true }));

  const running = await startServer(app);
  try {
    await request(running.origin, '/api/tasks');
    assert.equal(lines.length, 2);
    assert.equal(lines[0].level, 'info');
    assert.equal(lines[0].event, 'http_request');
    assert.equal(lines[1].level, 'warn');
    assert.equal(lines[1].event, 'slow_request');
    assert.equal(lines[1].requestId, 'req-slow');
    assert.equal(lines[1].thresholdMs, 100);
    assert.equal(lines[1].durationMs, 120);
  } finally {
    await running.close();
  }
});

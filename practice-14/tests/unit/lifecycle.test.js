import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';
import { createLogger } from '../../src/logger.js';

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const events = [];
  const lines = [];
  const logger = createLogger({
    output: (line) => lines.push(JSON.parse(line)),
    clock: () => '2026-12-14T00:00:00.000Z',
  });
  const server = {
    close(cb) {
      events.push('server.close');
      cb();
    },
  };
  const pool = {
    async end() {
      events.push('pool.end');
    },
  };

  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 500 });
  await shutdown('SIGTERM');

  assert.deepEqual(events, ['server.close', 'pool.end']);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].event, 'shutdown_complete');
  assert.equal(lines[0].signal, 'SIGTERM');
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let serverCloses = 0;
  let poolEnds = 0;
  const server = {
    close(cb) {
      serverCloses += 1;
      setTimeout(cb, 10);
    },
  };
  const pool = {
    async end() {
      poolEnds += 1;
    },
  };

  const shutdown = createShutdown({ server, pool, timeoutMs: 500 });
  const p1 = shutdown('SIGINT');
  const p2 = shutdown('SIGTERM');
  assert.equal(p1, p2);
  await Promise.all([p1, p2]);

  assert.equal(serverCloses, 1);
  assert.equal(poolEnds, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const server = {
    close() {
      // Имитация зависшего keep-alive соединения
    },
  };
  const pool = { async end() {} };
  const shutdown = createShutdown({ server, pool, timeoutMs: 25 });
  await assert.rejects(() => shutdown('SIGTERM'), /таймаут/i);
});

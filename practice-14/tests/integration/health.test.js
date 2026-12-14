import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';

async function withApp(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const throwingStore = {
    ping() {
      throw new Error('База не должна вызываться для liveness');
    },
  };
  await withApp({ store: throwingStore, releaseVersion: '1.0.0' }, async (origin) => {
    const res = await request(origin, '/health/live');
    assert.equal(res.response.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  const okStore = {
    async ping() {
      return true;
    },
  };
  await withApp({ store: okStore, releaseVersion: '1.0.0' }, async (origin) => {
    const res = await request(origin, '/health/ready');
    assert.equal(res.response.status, 200);
    assert.deepEqual(res.body, { status: 'ready', version: '1.0.0' });
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const failingStore = {
    async ping() {
      throw new Error('connect ECONNREFUSED postgresql://secret:pass@10.0.0.1:5432/db');
    },
  };
  await withApp({ store: failingStore, releaseVersion: '1.0.0' }, async (origin) => {
    const res = await request(origin, '/health/ready');
    assert.equal(res.response.status, 503);
    assert.deepEqual(res.body, { status: 'not_ready', version: '1.0.0' });
    assert.doesNotMatch(JSON.stringify(res.body), /ECONNREFUSED|secret|10\.0\.0\.1/);
  });
});

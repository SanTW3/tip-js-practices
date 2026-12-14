import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  const config = readConfig({
    DATABASE_URL: 'postgresql://example',
    API_HOST: '0.0.0.0',
  });
  assert.equal(config.host, '0.0.0.0');
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgresql://example', API_HOST: '' }),
    /API_HOST/,
  );
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgresql://example', API_HOST: '127.0.0.1 ' }),
    /API_HOST/,
  );
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.environment, 'development');
  assert.equal(config.logLevel, 'info');
  assert.equal(config.releaseVersion, '0.0.0-local');
  assert.equal(config.slowRequestThresholdMs, 500);
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgresql://example', NODE_ENV: 'staging' }),
    /NODE_ENV/,
  );
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgresql://example', LOG_LEVEL: 'trace' }),
    /LOG_LEVEL/,
  );
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgresql://example', RELEASE_VERSION: '1.0.0 alpha' }),
    /RELEASE_VERSION/,
  );
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () =>
      readConfig({
        DATABASE_URL: 'postgresql://example',
        NODE_ENV: 'production',
        ENABLE_DEBUG_RESET: 'true',
      }),
    /ENABLE_DEBUG_RESET/,
  );
});

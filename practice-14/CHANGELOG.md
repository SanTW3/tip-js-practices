# История изменений

## 1.0.0

### Добавлено

- Конфигурация среды (`API_HOST`, `NODE_ENV`, `LOG_LEVEL`, `RELEASE_VERSION`, `SLOW_REQUEST_MS`) с запретом `ENABLE_DEBUG_RESET=true` в production.
- Диагностические маршруты `GET /health/live` (liveness) и `GET /health/ready` (readiness с проверкой PostgreSQL).
- Структурированный JSON-логгер с уровнями, `X-Request-Id`, скрытием секретов (`[REDACTED]`) и событием `slow_request` уровня `warn` (вариант 5).
- Модуль корректного завершения работы (`createShutdown`) по `SIGINT`/`SIGTERM` с ограниченным таймаутом.
- 14 релизных тестов и тест индивидуального варианта 5 (итого 56 локальных тестов).

### Изменено

- Обновлена точка входа `src/server.js` и фабрика приложения `src/app.js` для подключения логгера, health-роутера и graceful shutdown.

### Исправлено

- В `tools/smoke.mjs` запрос `/api/tasks?limit=1` заменён на `/api/tasks`, так как `limit` не входит в поддерживаемые параметры фильтрации `parseFilters`.

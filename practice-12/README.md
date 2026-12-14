# Практическая работа № 12 — отчёт

**Тема:** Подключение API к базе данных

- ФИО: Резвухин Георгий Владиславович
- Группа: ЭФБО-17-25
- Вариант: 5
- ОС: macOS (Darwin)
- Node.js / npm: v24.14.1 / 11.11.0
- PostgreSQL / psql: PostgreSQL 18.6 / psql 18.6
- Коммит: локальная рабочая версия (перед публикацией в Git)

## Цель и результат

Express API подключён к постоянному хранилищу PostgreSQL вместо массива в памяти. Реализованы параметризованные построители SQL-запросов в `src/query-builders.js` и асинхронное хранилище `createPostgresStore` в `src/store.js`, включая транзакционный учебный `reset()`.

## Конфигурация

- Адрес и порт БД: `127.0.0.1:5433` (локальный кластер PostgreSQL 18.6)
- База данных: `tip_tasks`, роль: `tip_app`
- Адрес API: `http://127.0.0.1:5505/api`
- `.env.example` содержит шаблон переменных (`API_PORT`, `DATABASE_URL`, `ENABLE_DEBUG_RESET`) без секретов и хранится в Git.
- `.env` содержит рабочее подключение `DATABASE_URL` и добавлен в `.gitignore`, чтобы учётные данные не попали в репозиторий.

## Архитектура

Цепочка обработки: `Клиент / HTTP-запрос → Express (app.js, routes.js) → createPostgresStore (store.js) → pg.Pool (db.js) → PostgreSQL`.

Маршруты (`routes.js`), валидация (`validation.js`, `task-validation.js`) и обработчик ошибок (`errors.js`) не содержат SQL-запросов: весь SQL изолирован в `src/query-builders.js` и `src/store.js`.

## Реализованные запросы

| Операция | SQL и параметры | Фактический результат |
|---|---|---|
| Список и фильтры | `SELECT id, title, completed, priority, category_id AS "categoryId" FROM public.tasks [WHERE ...] ORDER BY id` (`$1..$n`) | Проверено тестами `check:queries`, `check:db` и `examples/query-demo.js` (7 активных задач при `completed = false`) |
| Чтение по id | `SELECT ... FROM public.tasks WHERE id = $1` (`[id]`) | Возвращает объект задачи или `null` |
| Создание | `INSERT INTO public.tasks (title, priority, category_id) VALUES ($1, $2, $3) RETURNING ...` | Назначает `id` и `completed = false` средствами БД |
| Частичное обновление | `UPDATE public.tasks SET <поля> WHERE id = $n RETURNING ...` | Обновляет только переданные поля в фиксированном порядке, возвращает строку или `null` |
| Удаление | `DELETE FROM public.tasks WHERE id = $1` (`[id]`) | Возвращает `result.rowCount === 1` |
| Reset-транзакция | `BEGIN` → `DELETE tasks` → `DELETE categories` → операторы `sql/02_seed.sql` (включая 2 `setval`) → `COMMIT` / `ROLLBACK` + `client.release()` | Проверено unit-тестом с мок-клиентом и реальным `POST /api/debug/reset` (`{ reset: true, total: 12 }`) |

Параметры передаются отдельно от текста запроса через плейсхолдеры `$1...$n`, а в `buildListTasksQuery` и `buildUpdateTaskQuery` соединяются только фиксированные SQL-фрагменты. В поиске `q` функция `escapeLikePattern` экранирует `\`, `%` и `_` (с `ESCAPE '\'`), сохраняя буквальный поиск подстроки. Алиас `category_id AS "categoryId"` сохраняет camelCase внешнего JSON-контракта.

## Запуск

```bash
npm ci
# Запуск локального PostgreSQL 18.6 (порт 5433, БД tip_tasks, роль tip_app)
# и указание DATABASE_URL в .env
npm start
# Демонстрация параметризованного запроса:
node --env-file=.env examples/query-demo.js
```

## Проверки

```bash
npm run check:queries
npm run check:api
npm run check:db
npm test
```

- `check:queries`: пройдено (`buildListTasksQuery`, `buildUpdateTaskQuery`, `escapeLikePattern`, `store` и транзакция `reset`).
- `check:api`: пройдено (HTTP-контракт, валидация, CORS, `reset`, перевод кодов ошибок PostgreSQL).
- `check:db`: пройдено с `DATABASE_URL=postgres://tip_app@127.0.0.1:5433/tip_tasks` (полный CRUD на реальной PostgreSQL).
- `npm test`: с `DATABASE_URL` в окружении — `tests 26, pass 25+1 (26 pass), fail 0, skipped 0`; без `DATABASE_URL` — `tests 26, pass 25, fail 0, skipped 1` (`DB-тест` пропускается).
- Перезапуск API сохраняет созданную запись: подтверждено (создана задача id `35`, после пересоздания `createApp` на том же пуле БД `GET /api/tasks/35` вернул `200`).
- Откат reset при ошибке: подтверждено unit-тестом (`reset откатывает ошибку и освобождает client`).
- Ручной браузерный протокол через интерфейс ПР8: не выполнялся (интеграция проверена автоматическими и прямыми HTTP-запросами).

## Индивидуальный вариант

**Вариант 5** (`categoryId=1`):
1. Выполнен сброс `POST /api/debug/reset` → `200`, `{ data: { reset: true, total: 12 } }`.
2. Создана задача `POST /api/tasks` с телом `{"title":"Задача БД вар 5","priority":"high","categoryId":1}` → `201`, `id: 35`, `completed: false`, `categoryId: 1`.
3. Выполнено перемещение в категорию 2: `PATCH /api/tasks/35` с телом `{"categoryId":2}` → `200`, `categoryId: 2`.
4. Отправлен некорректный `PATCH /api/tasks/35` с `{"title":"Новое","categoryId":999}` → `400 VALIDATION_ERROR`, частичное изменение не применено.
5. После имитации перезапуска API (новый `createPostgresStore(pool)` и `createApp`) запрос `GET /api/tasks/35` вернул `200` и `categoryId: 2`.

## Исправленная ошибка

- **Симптом:** при первом запуске `npm test` падал тест `reset выполняет транзакцию одним client и освобождает его` (`calls.filter(call => /setval/i.test(call.text)).length >= 2`).
- **Причина:** весь файл `sql/02_seed.sql` передавался одним вызовом `client.query(seedSql)`, из-за чего в журнале вызовов присутствовал только один вызов с `setval`.
- **Исправление:** `02_seed.sql` разбит на отдельные SQL-операторы по `;`, и каждый оператор выполняется отдельным вызовом `await client.query(stmt)`.
- **Повторная проверка:** повторный запуск `DATABASE_URL=... npm test` прошёл полностью (`pass 26, fail 0, skipped 0`).

## Контрольные вопросы

1. Параметризация (`$1, $2`) отделяет данные от синтаксиса SQL на уровне протокола PostgreSQL и предотвращает SQL-инъекции.
2. Последовательности `IDENTITY` не откатываются при `ROLLBACK` и не уменьшаются при `DELETE`, поэтому пропуски в `id` после ошибок или удалений нормальны.
3. Использование одного `client = await pool.connect()` гарантирует, что `BEGIN`, `DELETE`, `INSERT`, `setval` и `COMMIT`/`ROLLBACK` выполнятся в одной сессии и одной транзакции, а `finally { client.release(); }` предотвращает утечку соединений.

## Вывод

В отличие от ПР10, где данные хранились в массиве в памяти и терялись при остановке процесса, в ПР12 состояние сохраняется в PostgreSQL и переживает перезапуск сервера. Слой БД изолирован в `query-builders.js` и `store.js`, а все запросы параметризованы. Ограничение текущей версии — отсутствие автоматических миграций и аутентификации пользователей.

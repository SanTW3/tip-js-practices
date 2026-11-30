# Практическая работа 9

API чтения на Express.

Автор: Резвухин Георгий Владиславович, ЭФБО-17-25. Вариант 5.

## Запуск

Node.js 24.x, npm 11.x.

```sh
npm ci
npm start
```


## Проверки

`npm test` — фактический протокол в [verification.txt](verification.txt). Ручные браузерные сценарии не выполнены.

## Реализация

validation проверяет id и query; task-service отбирает записи; store хранит набор; routes формирует ответы; app подключает middleware, server открывает порт. Вариант: categoryId=1 → id [1,7,13]; categoryId=01 → 400. Исправлено отсутствие details.id в ошибке 404.

import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const CREATE_FIELDS = new Set(['title', 'priority', 'categoryId']);
const PATCH_FIELDS = new Set(['title', 'priority', 'categoryId', 'completed']);

// categoryIds — Set существующих id категорий.
// Возвращает НОВЫЙ объект только с нормализованными разрешёнными полями.
export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', {
      body: 'Тело запроса должно быть JSON-объектом.',
    });
  }

  const allowed = partial ? PATCH_FIELDS : CREATE_FIELDS;
  const details = Object.create(null);
  const out = {};

  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      details[key] = 'Неизвестное или запрещённое поле.';
    }
  }

  if (partial && Object.keys(value).length === 0) {
    details.body = 'Передайте хотя бы одно поле для обновления.';
  }

  if (!partial || Object.hasOwn(value, 'title')) {
    if (typeof value.title !== 'string') {
      details.title = 'Название должно быть строкой.';
    } else {
      const trimmed = value.title.trim();
      if (trimmed.length < 1 || trimmed.length > 100) {
        details.title = 'Название должно содержать от 1 до 100 символов.';
      } else {
        out.title = trimmed;
      }
    }
  }

  if (!partial || Object.hasOwn(value, 'priority')) {
    if (!PRIORITIES.has(value.priority)) {
      details.priority = 'Приоритет должен быть low, medium или high.';
    } else {
      out.priority = value.priority;
    }
  }

  if (!partial || Object.hasOwn(value, 'categoryId')) {
    if (
      typeof value.categoryId !== 'number' ||
      !Number.isSafeInteger(value.categoryId) ||
      value.categoryId <= 0
    ) {
      details.categoryId = 'categoryId должен быть положительным целым числом.';
    } else if (categoryIds && !categoryIds.has(value.categoryId)) {
      details.categoryId = 'Неизвестная категория.';
    } else {
      out.categoryId = value.categoryId;
    }
  }

  if (partial && Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') {
      details.completed = 'completed должен быть boolean.';
    } else {
      out.completed = value.completed;
    }
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  }

  return out;
}

export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters = {}) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null && filters.completed !== undefined) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }
  if (filters.priority !== null && filters.priority !== undefined) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }
  if (filters.categoryId !== null && filters.categoryId !== undefined) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }
  if (typeof filters.q === 'string' && filters.q.length > 0) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const whereClause = conditions.length > 0 ? `\nWHERE ${conditions.join(' AND ')}` : '';
  return {
    text: `SELECT${taskColumns}\nFROM public.tasks${whereClause}\nORDER BY id`,
    values,
  };
}

const UPDATE_FIELD_MAP = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];

export function buildUpdateTaskQuery(id, changes) {
  const setClauses = [];
  const values = [];

  for (const [prop, column] of UPDATE_FIELD_MAP) {
    if (Object.hasOwn(changes, prop)) {
      values.push(changes[prop]);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  if (setClauses.length === 0) {
    throw new TypeError('Нет полей для обновления.');
  }

  values.push(id);
  return {
    text: `UPDATE public.tasks\nSET ${setClauses.join(', ')}\nWHERE id = $${values.length}\nRETURNING${taskColumns}`,
    values,
  };
}

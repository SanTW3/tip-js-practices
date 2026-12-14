import { createPool } from '../src/db.js';
import { buildListTasksQuery } from '../src/query-builders.js';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) throw new Error('Не задан DATABASE_URL.');

const pool = createPool(connectionString);

try {
  const query = buildListTasksQuery({ completed: false });
  console.log('SQL-запрос:');
  console.log(query.text);
  console.log('Параметры:', query.values);
  const result = await pool.query(query);
  console.log('Результат запроса:');
  console.table(result.rows);
} finally {
  await pool.end();
}

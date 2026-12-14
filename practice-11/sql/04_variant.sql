-- Вариант 5: Категории с двумя и более выполненными задачами, через HAVING.
SELECT
  c.id,
  c.name,
  count(t.id) FILTER (WHERE t.completed = true) AS completed_tasks
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) FILTER (WHERE t.completed = true) >= 2
ORDER BY c.id;

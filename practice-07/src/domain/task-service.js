// Вспомогательная реализация проверки формы из ПР7.
export function validateTaskDraft(draft, categories) {
  const value = {
    title: typeof draft.title === 'string' ? draft.title.trim() : '',
    priority: draft.priority, categoryId: Number(draft.categoryId),
  };
  const errors = {};
  if (!value.title || value.title.length > 100) errors.title = 'Название: от 1 до 100 символов.';
  if (!['low', 'medium', 'high'].includes(value.priority)) errors.priority = 'Выберите приоритет.';
  if (!Number.isSafeInteger(value.categoryId) || !categories.some(c => c.id === value.categoryId)) errors.categoryId = 'Выберите категорию.';
  return { valid: Object.keys(errors).length === 0, value, errors };
}

export function selectTasks(tasks, f) { return tasks.filter(t => (!f.q || t.title.toLowerCase().includes(f.q.trim().toLowerCase())) && (!f.completed || t.completed === (f.completed === 'true')) && (!f.priority || t.priority === f.priority) && (!f.categoryId || t.categoryId === Number(f.categoryId))); }
export function getTaskStats(tasks) { const completed = tasks.filter(t => t.completed).length; return { total: tasks.length, completed, active: tasks.length-completed }; }
export function addTask(tasks, value, id) { if (!Number.isSafeInteger(id) || id <= 0 || tasks.some(t=>t.id===id)) throw new RangeError('Неверный id'); return [...tasks, {title:value.title, priority:value.priority, categoryId:value.categoryId, id, completed:false}]; }
export function updateTask(tasks,id,value) { return tasks.map(t=>t.id===id ? {...t,title:value.title,priority:value.priority,categoryId:value.categoryId} : t); }
export function toggleTask(tasks,id) { return tasks.map(t=>t.id===id ? {...t,completed:!t.completed}:t); }
export function removeTask(tasks,id) { return tasks.filter(t=>t.id!==id); }

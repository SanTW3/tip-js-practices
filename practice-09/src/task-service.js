export function selectTasks(tasks,f){return tasks.filter(t=>(f.completed===null||t.completed===f.completed)&&(f.priority===null||t.priority===f.priority)&&(f.categoryId===null||t.categoryId===f.categoryId)&&t.title.toLowerCase().includes(f.q.toLowerCase()));}
export function findTask(tasks,id){return tasks.find(t=>t.id===id)??null;}

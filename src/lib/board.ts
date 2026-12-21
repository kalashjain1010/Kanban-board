import { arrayMove } from "@dnd-kit/sortable";
import { Column, Id, Task } from "../types";

export function createId(): Id {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Moves `activeId` to the position of `overId`. Unknown ids leave the list unchanged. */
export function moveColumn(columns: Column[], activeId: Id, overId: Id): Column[] {
  const from = columns.findIndex((c) => c.id === activeId);
  const to = columns.findIndex((c) => c.id === overId);
  if (from === -1 || to === -1 || from === to) return columns;
  return arrayMove(columns, from, to);
}

/** Moves a task onto another task's slot, adopting that task's column. */
export function moveTaskOverTask(tasks: Task[], activeId: Id, overId: Id): Task[] {
  const from = tasks.findIndex((t) => t.id === activeId);
  const to = tasks.findIndex((t) => t.id === overId);
  if (from === -1 || to === -1 || from === to) return tasks;

  const columnId = tasks[to].columnId;
  const moved =
    tasks[from].columnId === columnId
      ? tasks
      : tasks.map((t, i) => (i === from ? { ...t, columnId } : t));
  return arrayMove(moved, from, to);
}

/** Moves a task into a column (appending it after that column's last task). */
export function moveTaskToColumn(tasks: Task[], activeId: Id, columnId: Id): Task[] {
  const from = tasks.findIndex((t) => t.id === activeId);
  if (from === -1 || tasks[from].columnId === columnId) return tasks;

  const task = { ...tasks[from], columnId };
  const rest = tasks.filter((_, i) => i !== from);
  let lastInColumn = -1;
  rest.forEach((t, i) => {
    if (t.columnId === columnId) lastInColumn = i;
  });
  const insertAt = lastInColumn === -1 ? rest.length : lastInColumn + 1;
  return [...rest.slice(0, insertAt), task, ...rest.slice(insertAt)];
}

export function matchesFilter(
  task: Task,
  query: string,
  priority: Task["priority"] | "all"
): boolean {
  if (priority !== "all" && task.priority !== priority) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    task.title.toLowerCase().includes(q) ||
    task.description.toLowerCase().includes(q)
  );
}

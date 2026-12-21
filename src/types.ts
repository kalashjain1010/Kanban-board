export type Id = string;

export const PRIORITIES = ["none", "low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

export type Column = {
  id: Id;
  title: string;
};

export type Task = {
  id: Id;
  columnId: Id;
  title: string;
  description: string;
  priority: Priority;
  /** Local calendar date, `YYYY-MM-DD`. */
  dueDate: string | null;
};

export type Board = {
  columns: Column[];
  tasks: Task[];
};

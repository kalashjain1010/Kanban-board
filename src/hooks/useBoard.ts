import { useCallback, useEffect, useMemo, useState } from "react";
import { Board, Column, Id, Task } from "../types";
import { createId } from "../lib/board";
import { createSampleBoard } from "../lib/sampleData";
import { StorageLike, loadBoard, saveBoard } from "../lib/storage";

function getStorage(): StorageLike {
  try {
    return window.localStorage;
  } catch {
    const memory = new Map<string, string>();
    return {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => void memory.set(k, v),
      removeItem: (k) => void memory.delete(k),
    };
  }
}

export type DeletedColumn = { column: Column; index: number; tasks: Task[] };
export type DeletedTask = { task: Task; index: number };

export function useBoard() {
  const storage = useMemo(getStorage, []);
  const [board, setBoard] = useState<Board>(() =>
    loadBoard(storage, () => createSampleBoard())
  );

  useEffect(() => {
    saveBoard(storage, board);
  }, [storage, board]);

  const setColumns = useCallback(
    (update: (columns: Column[]) => Column[]) =>
      setBoard((b) => ({ ...b, columns: update(b.columns) })),
    []
  );

  const setTasks = useCallback(
    (update: (tasks: Task[]) => Task[]) =>
      setBoard((b) => ({ ...b, tasks: update(b.tasks) })),
    []
  );

  const addColumn = useCallback(
    (title: string) =>
      setColumns((cols) => [...cols, { id: createId(), title }]),
    [setColumns]
  );

  const renameColumn = useCallback(
    (id: Id, title: string) =>
      setColumns((cols) => cols.map((c) => (c.id === id ? { ...c, title } : c))),
    [setColumns]
  );

  const deleteColumn = useCallback(
    (id: Id): DeletedColumn | null => {
      const index = board.columns.findIndex((c) => c.id === id);
      if (index === -1) return null;
      const snapshot = {
        column: board.columns[index],
        index,
        tasks: board.tasks.filter((t) => t.columnId === id),
      };
      setBoard((b) => ({
        columns: b.columns.filter((c) => c.id !== id),
        tasks: b.tasks.filter((t) => t.columnId !== id),
      }));
      return snapshot;
    },
    [board]
  );

  const restoreColumn = useCallback(({ column, index, tasks }: DeletedColumn) => {
    setBoard((b) => {
      if (b.columns.some((c) => c.id === column.id)) return b;
      const columns = [...b.columns];
      columns.splice(Math.min(index, columns.length), 0, column);
      return { columns, tasks: [...b.tasks, ...tasks] };
    });
  }, []);

  const addTask = useCallback(
    (columnId: Id, title: string) =>
      setTasks((tasks) => [
        ...tasks,
        {
          id: createId(),
          columnId,
          title,
          description: "",
          priority: "none",
          dueDate: null,
        },
      ]),
    [setTasks]
  );

  const updateTask = useCallback(
    (id: Id, patch: Partial<Omit<Task, "id">>) =>
      setTasks((tasks) => {
        const current = tasks.find((t) => t.id === id);
        if (!current) return tasks;
        const updated = { ...current, ...patch };
        const rest = tasks.filter((t) => t.id !== id);
        if (patch.columnId && patch.columnId !== current.columnId) {
          // Changing status from the dialog moves the task to the end of its new column.
          return [...rest, updated];
        }
        return tasks.map((t) => (t.id === id ? updated : t));
      }),
    [setTasks]
  );

  const deleteTask = useCallback(
    (id: Id): DeletedTask | null => {
      const index = board.tasks.findIndex((t) => t.id === id);
      if (index === -1) return null;
      const snapshot = { task: board.tasks[index], index };
      setTasks((tasks) => tasks.filter((t) => t.id !== id));
      return snapshot;
    },
    [board.tasks, setTasks]
  );

  const restoreTask = useCallback(({ task, index }: DeletedTask) => {
    setBoard((b) => {
      if (
        b.tasks.some((t) => t.id === task.id) ||
        !b.columns.some((c) => c.id === task.columnId)
      ) {
        return b;
      }
      const tasks = [...b.tasks];
      tasks.splice(Math.min(index, tasks.length), 0, task);
      return { ...b, tasks };
    });
  }, []);

  return {
    board,
    setBoard,
    setColumns,
    setTasks,
    addColumn,
    renameColumn,
    deleteColumn,
    restoreColumn,
    addTask,
    updateTask,
    deleteTask,
    restoreTask,
  };
}

export type BoardApi = ReturnType<typeof useBoard>;

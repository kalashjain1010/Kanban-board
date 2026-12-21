import { Board, Column, PRIORITIES, Priority, Task } from "../types";
import { isISODate } from "./date";

export const SCHEMA_VERSION = 2;
export const STORAGE_KEY = "kanban-board:v2";
/** Version 1 stored columns and tasks under separate keys, with `content` instead of `title`. */
export const LEGACY_COLUMNS_KEY = "kanban-board:columns";
export const LEGACY_TASKS_KEY = "kanban-board:tasks";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type UnknownRecord = Record<string, unknown>;

const isRecord = (v: unknown): v is UnknownRecord =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isId = (v: unknown): v is string | number =>
  (typeof v === "string" && v.length > 0) || typeof v === "number";

function sanitizeColumns(raw: unknown[]): Column[] {
  const seen = new Set<string>();
  const columns: Column[] = [];
  for (const item of raw) {
    if (!isRecord(item) || !isId(item.id)) continue;
    const id = String(item.id);
    if (seen.has(id)) continue;
    seen.add(id);
    columns.push({
      id,
      title: typeof item.title === "string" ? item.title : "Untitled",
    });
  }
  return columns;
}

function sanitizeTasks(raw: unknown[], columnIds: Set<string>): Task[] {
  const seen = new Set<string>();
  const tasks: Task[] = [];
  for (const item of raw) {
    if (!isRecord(item) || !isId(item.id) || !isId(item.columnId)) continue;
    const id = String(item.id);
    const columnId = String(item.columnId);
    if (seen.has(id) || !columnIds.has(columnId)) continue;
    seen.add(id);

    const title =
      typeof item.title === "string"
        ? item.title
        : typeof item.content === "string"
        ? item.content
        : "";
    tasks.push({
      id,
      columnId,
      title,
      description: typeof item.description === "string" ? item.description : "",
      priority: PRIORITIES.includes(item.priority as Priority)
        ? (item.priority as Priority)
        : "none",
      dueDate: isISODate(item.dueDate) ? item.dueDate : null,
    });
  }
  return tasks;
}

/**
 * Validates and migrates any supported board shape (current or version 1,
 * from storage or an imported file). Returns null if it isn't a board.
 */
export function parseBoard(data: unknown): Board | null {
  if (!isRecord(data) || !Array.isArray(data.columns)) return null;
  if (typeof data.version === "number" && data.version > SCHEMA_VERSION) {
    return null;
  }
  const columns = sanitizeColumns(data.columns);
  const columnIds = new Set(columns.map((c) => c.id));
  const tasks = Array.isArray(data.tasks)
    ? sanitizeTasks(data.tasks, columnIds)
    : [];
  return { columns, tasks };
}

export function serializeBoard(board: Board): string {
  return JSON.stringify({ version: SCHEMA_VERSION, ...board });
}

function readJSON(storage: StorageLike, key: string): unknown {
  const raw = storage.getItem(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

export function loadBoard(storage: StorageLike, fallback: () => Board): Board {
  try {
    const current = parseBoard(readJSON(storage, STORAGE_KEY));
    if (current) return current;

    const legacyColumns = readJSON(storage, LEGACY_COLUMNS_KEY);
    if (legacyColumns !== undefined) {
      const migrated = parseBoard({
        columns: legacyColumns,
        tasks: readJSON(storage, LEGACY_TASKS_KEY) ?? [],
      });
      if (migrated && saveBoard(storage, migrated)) {
        storage.removeItem(LEGACY_COLUMNS_KEY);
        storage.removeItem(LEGACY_TASKS_KEY);
        return migrated;
      }
      if (migrated) return migrated;
    }
  } catch {
    // Storage access can throw (e.g. blocked cookies); use the fallback.
  }
  return fallback();
}

export function saveBoard(storage: StorageLike, board: Board): boolean {
  try {
    storage.setItem(STORAGE_KEY, serializeBoard(board));
    return true;
  } catch {
    return false;
  }
}

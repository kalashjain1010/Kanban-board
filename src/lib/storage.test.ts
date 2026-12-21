import { describe, expect, it } from "vitest";
import { Board } from "../types";
import {
  LEGACY_COLUMNS_KEY,
  LEGACY_TASKS_KEY,
  STORAGE_KEY,
  StorageLike,
  loadBoard,
  parseBoard,
  saveBoard,
  serializeBoard,
} from "./storage";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: StorageLike = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
  return { storage, data };
}

const fallback = (): Board => ({
  columns: [{ id: "fallback", title: "Fallback" }],
  tasks: [],
});

const v1Columns = [
  { id: "todo", title: "Todo" },
  { id: 4821, title: "Column 4" },
];
const v1Tasks = [
  { id: "1", columnId: "todo", content: "List admin APIs" },
  { id: 77, columnId: 4821, content: "Numeric ids from Math.random()" },
];

describe("parseBoard", () => {
  it("migrates the version 1 shape (content, numeric ids)", () => {
    expect(parseBoard({ columns: v1Columns, tasks: v1Tasks })).toEqual({
      columns: [
        { id: "todo", title: "Todo" },
        { id: "4821", title: "Column 4" },
      ],
      tasks: [
        {
          id: "1",
          columnId: "todo",
          title: "List admin APIs",
          description: "",
          priority: "none",
          dueDate: null,
        },
        {
          id: "77",
          columnId: "4821",
          title: "Numeric ids from Math.random()",
          description: "",
          priority: "none",
          dueDate: null,
        },
      ],
    });
  });

  it("round-trips the current shape", () => {
    const board: Board = {
      columns: [{ id: "a", title: "A" }],
      tasks: [
        {
          id: "t",
          columnId: "a",
          title: "Ship it",
          description: "Notes",
          priority: "urgent",
          dueDate: "2026-12-24",
        },
      ],
    };
    expect(parseBoard(JSON.parse(serializeBoard(board)))).toEqual(board);
  });

  it("drops invalid, duplicate and orphaned items and normalizes bad fields", () => {
    const board = parseBoard({
      version: 2,
      columns: [{ id: "a", title: "A" }, { id: "a", title: "Dup" }, { title: "No id" }, null],
      tasks: [
        { id: "1", columnId: "a", title: "ok", priority: "bogus", dueDate: "2026-02-30" },
        { id: "1", columnId: "a", title: "duplicate" },
        { id: "2", columnId: "missing", title: "orphan" },
        "not a task",
      ],
    });
    expect(board?.columns).toEqual([{ id: "a", title: "A" }]);
    expect(board?.tasks).toEqual([
      { id: "1", columnId: "a", title: "ok", description: "", priority: "none", dueDate: null },
    ]);
  });

  it("rejects non-boards and boards from a newer schema", () => {
    expect(parseBoard(null)).toBeNull();
    expect(parseBoard([])).toBeNull();
    expect(parseBoard({ tasks: [] })).toBeNull();
    expect(parseBoard({ version: 99, columns: [], tasks: [] })).toBeNull();
  });
});

describe("loadBoard / saveBoard", () => {
  it("uses the fallback when storage is empty", () => {
    const { storage } = memoryStorage();
    expect(loadBoard(storage, fallback)).toEqual(fallback());
  });

  it("migrates version 1 keys into the versioned key and removes them", () => {
    const { storage, data } = memoryStorage({
      [LEGACY_COLUMNS_KEY]: JSON.stringify(v1Columns),
      [LEGACY_TASKS_KEY]: JSON.stringify(v1Tasks),
    });
    const board = loadBoard(storage, fallback);

    expect(board.columns.map((c) => c.id)).toEqual(["todo", "4821"]);
    expect(board.tasks.map((t) => t.title)).toEqual([
      "List admin APIs",
      "Numeric ids from Math.random()",
    ]);
    expect(data.has(LEGACY_COLUMNS_KEY)).toBe(false);
    expect(data.has(LEGACY_TASKS_KEY)).toBe(false);
    expect(JSON.parse(data.get(STORAGE_KEY)!)).toMatchObject({ version: 2 });
  });

  it("keeps an intentionally empty board instead of reseeding", () => {
    const { storage } = memoryStorage();
    saveBoard(storage, { columns: [], tasks: [] });
    expect(loadBoard(storage, fallback)).toEqual({ columns: [], tasks: [] });
  });

  it("falls back to legacy data when the current key is corrupt", () => {
    const { storage } = memoryStorage({
      [STORAGE_KEY]: "{not json",
      [LEGACY_COLUMNS_KEY]: JSON.stringify(v1Columns),
    });
    expect(loadBoard(storage, fallback).columns).toHaveLength(2);
  });

  it("survives storage that throws", () => {
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => undefined,
    };
    expect(loadBoard(throwing, fallback)).toEqual(fallback());
    expect(saveBoard(throwing, fallback())).toBe(false);
  });
});

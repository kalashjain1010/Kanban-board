import { describe, expect, it } from "vitest";
import { Column, Task } from "../types";
import {
  matchesFilter,
  moveColumn,
  moveTaskOverTask,
  moveTaskToColumn,
} from "./board";

const columns: Column[] = [
  { id: "a", title: "A" },
  { id: "b", title: "B" },
  { id: "c", title: "C" },
];

const t = (id: string, columnId: string, extra: Partial<Task> = {}): Task => ({
  id,
  columnId,
  title: id,
  description: "",
  priority: "none",
  dueDate: null,
  ...extra,
});

const tasks = [t("a1", "a"), t("a2", "a"), t("b1", "b"), t("a3", "a")];
const layout = (list: Task[]) => list.map((x) => `${x.columnId}:${x.id}`);

describe("moveColumn", () => {
  it("moves a column to the target's position", () => {
    expect(moveColumn(columns, "c", "a").map((c) => c.id)).toEqual(["c", "a", "b"]);
  });

  it("ignores unknown ids (e.g. a task id) instead of moving the last column", () => {
    expect(moveColumn(columns, "a1", "b")).toBe(columns);
    expect(moveColumn(columns, "a", "a1")).toBe(columns);
  });
});

describe("moveTaskOverTask", () => {
  it("reorders within a column", () => {
    expect(layout(moveTaskOverTask(tasks, "a1", "a3"))).toEqual([
      "a:a2",
      "b:b1",
      "a:a3",
      "a:a1",
    ]);
  });

  it("moves into another column and adopts its id", () => {
    const result = moveTaskOverTask(tasks, "a2", "b1");
    expect(layout(result)).toEqual(["a:a1", "b:b1", "b:a2", "a:a3"]);
  });

  it("does not mutate the input", () => {
    const copy = structuredClone(tasks);
    moveTaskOverTask(tasks, "a2", "b1");
    expect(tasks).toEqual(copy);
  });
});

describe("moveTaskToColumn", () => {
  it("appends after the column's last task", () => {
    expect(layout(moveTaskToColumn(tasks, "b1", "a"))).toEqual([
      "a:a1",
      "a:a2",
      "a:a3",
      "a:b1",
    ]);
  });

  it("works for an empty column", () => {
    expect(layout(moveTaskToColumn(tasks, "a1", "c"))).toEqual([
      "a:a2",
      "b:b1",
      "a:a3",
      "c:a1",
    ]);
  });

  it("is a no-op when the task is already in that column", () => {
    expect(moveTaskToColumn(tasks, "a1", "a")).toBe(tasks);
  });
});

describe("matchesFilter", () => {
  const task = t("x", "a", {
    title: "Fix login bug",
    description: "Happens on Safari",
    priority: "high",
  });

  it("matches title and description case-insensitively", () => {
    expect(matchesFilter(task, "LOGIN", "all")).toBe(true);
    expect(matchesFilter(task, "safari", "all")).toBe(true);
    expect(matchesFilter(task, "chrome", "all")).toBe(false);
  });

  it("filters by priority", () => {
    expect(matchesFilter(task, "", "high")).toBe(true);
    expect(matchesFilter(task, "", "low")).toBe(false);
  });
});

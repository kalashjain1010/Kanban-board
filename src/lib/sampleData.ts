import { Board, Priority, Task } from "../types";
import { addDays, todayISO } from "./date";

export function createSampleBoard(today = todayISO()): Board {
  const columns = [
    { id: "todo", title: "To do" },
    { id: "doing", title: "In progress" },
    { id: "review", title: "In review" },
    { id: "done", title: "Done" },
  ];

  let n = 0;
  const task = (
    columnId: string,
    title: string,
    priority: Priority = "none",
    dueInDays: number | null = null,
    description = ""
  ): Task => ({
    id: `sample-${++n}`,
    columnId,
    title,
    description,
    priority,
    dueDate: dueInDays === null ? null : addDays(today, dueInDays),
  });

  const tasks = [
    task(
      "todo",
      "Design database schema",
      "high",
      3,
      "Users, boards, columns and tasks. Include indexes for the board view query."
    ),
    task("todo", "Add OTP verification to sign-up", "medium", 7),
    task("todo", "Write onboarding copy", "low"),
    task("todo", "Integrate SSL certificates into deploy workflow"),
    task(
      "doing",
      "Build responsive dashboard layout",
      "high",
      1,
      "Sidebar collapses below 1024px. Cards stack on mobile."
    ),
    task("doing", "Set up error logging and monitoring", "medium", 0),
    task("doing", "Fix flaky login test", "urgent", -1),
    task("review", "Security review of auth endpoints", "high", 2),
    task("review", "Competitor analysis summary", "low"),
    task("done", "Create UI kit documentation"),
    task("done", "Deliver dashboard prototype", "medium"),
  ];

  return { columns, tasks };
}

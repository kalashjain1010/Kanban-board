import { CalendarDays } from "lucide-react";
import { Priority } from "../types";
import { cn } from "../lib/cn";
import { dueStatus, formatDue } from "../lib/date";
import { PRIORITY_LABEL } from "../lib/priority";

const PRIORITY_STYLE: Record<Exclude<Priority, "none">, string> = {
  low: "bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-300",
  medium: "bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  high: "bg-orange-500/10 text-orange-700 ring-orange-500/25 dark:text-orange-300",
  urgent: "bg-red-500/10 text-red-700 ring-red-500/25 dark:text-red-300",
};

const PRIORITY_DOT: Record<Exclude<Priority, "none">, string> = {
  low: "bg-sky-500",
  medium: "bg-amber-500",
  high: "bg-orange-500",
  urgent: "bg-red-500",
};

const chip =
  "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium leading-4 ring-1 ring-inset";

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === "none") return null;
  return (
    <span className={cn(chip, PRIORITY_STYLE[priority])}>
      <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOT[priority])} />
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

const DUE_STYLE = {
  overdue: "bg-red-500/10 text-red-700 ring-red-500/25 dark:text-red-300",
  today: "bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  soon: "bg-fg/[0.04] text-fg ring-line",
  later: "bg-fg/[0.04] text-muted ring-line",
};

export function DueChip({ date, today }: { date: string; today: string }) {
  const status = dueStatus(date, today);
  return (
    <span
      className={cn(chip, DUE_STYLE[status])}
      title={status === "overdue" ? `Overdue (due ${date})` : `Due ${date}`}
    >
      <CalendarDays className="h-3 w-3" aria-hidden />
      <span className="sr-only">{status === "overdue" ? "Overdue, due" : "Due"}</span>
      {formatDue(date, today)}
    </span>
  );
}

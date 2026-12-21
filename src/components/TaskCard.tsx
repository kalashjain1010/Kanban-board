import { forwardRef, HTMLAttributes } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Id, Task } from "../types";
import { cn } from "../lib/cn";
import { DueChip, PriorityBadge } from "./TaskMeta";

type ViewProps = {
  task: Task;
  today: string;
  variant?: "default" | "placeholder" | "overlay";
} & HTMLAttributes<HTMLDivElement>;

export const TaskCardView = forwardRef<HTMLDivElement, ViewProps>(
  function TaskCardView({ task, today, variant = "default", className, ...rest }, ref) {
    return (
      <div
        ref={ref}
        {...rest}
        className={cn(
          "group relative select-none rounded-lg bg-surface p-3 text-left [-webkit-touch-callout:none] touch-manipulation",
          variant === "default" &&
            "cursor-grab shadow-card transition-shadow hover:shadow-card-hover",
          variant === "placeholder" &&
            "bg-accent-soft/60 shadow-none outline-dashed outline-2 -outline-offset-2 outline-accent/40",
          variant === "overlay" && "cursor-grabbing shadow-lifted rotate-[1.5deg]",
          className
        )}
      >
        <div className={cn(variant === "placeholder" && "invisible")}>
          <p className="break-words text-sm font-medium leading-snug text-fg">
            {task.title.trim() || (
              <span className="italic text-subtle">Untitled</span>
            )}
          </p>
          {task.description && (
            <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-muted">
              {task.description}
            </p>
          )}
          {(task.priority !== "none" || task.dueDate) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <PriorityBadge priority={task.priority} />
              {task.dueDate && <DueChip date={task.dueDate} today={today} />}
            </div>
          )}
        </div>
      </div>
    );
  }
);

interface Props {
  task: Task;
  today: string;
  onOpen: (id: Id) => void;
}

function TaskCard({ task, today, onOpen }: Props) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: "Task", task },
  });

  return (
    <TaskCardView
      ref={(node) => {
        setNodeRef(node);
        setActivatorNodeRef(node);
      }}
      task={task}
      today={today}
      variant={isDragging ? "placeholder" : "default"}
      style={{ transition, transform: CSS.Translate.toString(transform) }}
      {...attributes}
      {...listeners}
      aria-roledescription="draggable task"
      onClick={() => onOpen(task.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) {
          e.preventDefault();
          onOpen(task.id);
          return;
        }
        listeners?.onKeyDown?.(e);
      }}
    />
  );
}

export default TaskCard;

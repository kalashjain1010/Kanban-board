import { CSSProperties, HTMLAttributes, ReactNode, forwardRef, useRef, useState } from "react";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Column, Id, Task } from "../types";
import { cn } from "../lib/cn";
import Menu from "./Menu";
import TaskCard, { TaskCardView } from "./TaskCard";

const COLUMN_WIDTH = "w-[calc(100vw-3rem)] max-w-[20rem] sm:w-72";

type ShellProps = {
  title: ReactNode;
  count: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  highlight?: boolean;
  variant?: "default" | "placeholder" | "overlay";
  headerProps?: HTMLAttributes<HTMLDivElement> & { ref?: (el: HTMLElement | null) => void };
  style?: CSSProperties;
};

const ColumnShell = forwardRef<HTMLElement, ShellProps>(function ColumnShell(
  { title, count, actions, footer, children, highlight, variant = "default", headerProps, style },
  ref
) {
  const { ref: headerRef, className: headerClassName, ...headerRest } = headerProps ?? {};
  return (
    <section
      ref={ref}
      style={style}
      className={cn(
        COLUMN_WIDTH,
        "flex max-h-full shrink-0 snap-center flex-col rounded-xl bg-column transition-[box-shadow,background-color]",
        highlight && "bg-accent-soft/50 ring-2 ring-accent/40",
        variant === "placeholder" &&
          "bg-accent-soft/40 outline-dashed outline-2 -outline-offset-2 outline-accent/40",
        variant === "overlay" && "rotate-1 shadow-lifted"
      )}
    >
      <div className={cn("flex min-h-0 flex-1 flex-col", variant === "placeholder" && "invisible")}>
        <div
          ref={headerRef}
          {...headerRest}
          className={cn(
            "flex items-center gap-2 rounded-t-xl py-2 pl-3 pr-1.5",
            variant === "overlay" ? "cursor-grabbing" : "cursor-grab",
            headerClassName
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">{title}</div>
          <span className="rounded-full bg-fg/[0.06] px-2 py-0.5 text-xs font-medium tabular-nums text-muted">
            {count}
          </span>
          {actions}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-1 pt-0.5">
          {children}
        </div>
        {footer}
      </div>
    </section>
  );
});

interface Props {
  column: Column;
  tasks: Task[];
  totalCount: number;
  filtering: boolean;
  today: string;
  isDropTarget: boolean;
  isTaskDragging: boolean;
  onOpenTask: (id: Id) => void;
  onRename: (id: Id, title: string) => void;
  onDelete: (id: Id) => void;
  onAddTask: (columnId: Id, title: string) => void;
}

function ColumnContainer({
  column,
  tasks,
  totalCount,
  filtering,
  today,
  isDropTarget,
  isTaskDragging,
  onOpenTask,
  onRename,
  onDelete,
  onAddTask,
}: Props) {
  const [renaming, setRenaming] = useState(false);
  const headerEl = useRef<HTMLElement | null>(null);

  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: { type: "Column", column },
    disabled: renaming,
  });

  const finishRename = (value: string | null, refocus: boolean) => {
    const title = value?.trim();
    if (title && title !== column.title) onRename(column.id, title);
    setRenaming(false);
    if (refocus) requestAnimationFrame(() => headerEl.current?.focus());
  };

  const countLabel = filtering ? `${tasks.length}/${totalCount}` : `${totalCount}`;

  return (
    <ColumnShell
      ref={setNodeRef}
      style={{ transition, transform: CSS.Translate.toString(transform) }}
      variant={isDragging ? "placeholder" : "default"}
      highlight={isDropTarget}
      count={countLabel}
      headerProps={{
        ref: (el) => {
          headerEl.current = el;
          setActivatorNodeRef(el);
        },
        // While renaming, the header must not be a (disabled) button wrapping the input.
        ...(renaming
          ? {}
          : {
              ...attributes,
              ...listeners,
              "aria-roledescription": "draggable column",
              "aria-label": `${column.title}, ${totalCount} ${totalCount === 1 ? "task" : "tasks"}`,
            }),
        onKeyDown: (e) => {
          if (e.key === "Enter" && e.target === e.currentTarget) {
            e.preventDefault();
            setRenaming(true);
            return;
          }
          listeners?.onKeyDown?.(e);
        },
      }}
      title={
        renaming ? (
          <input
            autoFocus
            defaultValue={column.title}
            aria-label="Column name"
            maxLength={60}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={(e) => finishRename(e.currentTarget.value, false)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") finishRename(e.currentTarget.value, true);
              if (e.key === "Escape") finishRename(null, true);
            }}
            className="field h-7 px-2 py-0 text-sm font-semibold"
          />
        ) : (
          <h2
            className="truncate text-sm font-semibold text-fg"
            onClick={() => setRenaming(true)}
            title="Click to rename"
          >
            {column.title}
          </h2>
        )
      }
      actions={
        <Menu
          label={`${column.title} column actions`}
          icon={<MoreHorizontal className="h-4 w-4" />}
          items={[
            {
              label: "Rename",
              icon: <Pencil className="h-4 w-4" />,
              onSelect: () => setRenaming(true),
            },
            "separator",
            {
              label: "Delete column",
              icon: <Trash2 className="h-4 w-4" />,
              danger: true,
              onSelect: () => onDelete(column.id),
            },
          ]}
        />
      }
      footer={<TaskComposer onAdd={(title) => onAddTask(column.id, title)} />}
    >
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} today={today} onOpen={onOpenTask} />
        ))}
      </SortableContext>
      {tasks.length === 0 && (
        <EmptyColumn filtering={filtering && totalCount > 0} active={isTaskDragging} />
      )}
    </ColumnShell>
  );
}

function EmptyColumn({ filtering, active }: { filtering: boolean; active: boolean }) {
  return (
    <div
      className={cn(
        "flex min-h-[5.5rem] items-center justify-center rounded-lg border border-dashed px-3 text-center text-xs transition-colors",
        active ? "border-accent/60 bg-accent-soft/60 text-accent" : "border-line-strong text-subtle"
      )}
    >
      {active ? "Drop here" : filtering ? "No matching tasks" : "No tasks yet"}
    </div>
  );
}

function TaskComposer({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  const submit = () => {
    const title = value.trim();
    if (!title) return;
    onAdd(title);
    setValue("");
  };

  if (!open) {
    return (
      <div className="p-2 pt-1">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-ghost w-full justify-start px-2"
        >
          <Plus className="h-4 w-4" />
          Add task
        </button>
      </div>
    );
  }

  return (
    <form
      className="p-2 pt-1"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        autoFocus
        rows={2}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape") {
            setValue("");
            setOpen(false);
          }
        }}
        onBlur={() => {
          if (!value.trim()) setOpen(false);
        }}
        placeholder="Task title"
        aria-label="New task title"
        className="field resize-none shadow-card"
      />
      <div className="mt-2 flex items-center gap-1.5">
        <button type="submit" className="btn-primary" disabled={!value.trim()}>
          Add
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setValue("");
            setOpen(false);
          }}
        >
          Cancel
        </button>
        <span className="ml-auto hidden text-[11px] text-subtle sm:inline">Enter ↵</span>
      </div>
    </form>
  );
}

export function ColumnOverlay({
  column,
  tasks,
  today,
}: {
  column: Column;
  tasks: Task[];
  today: string;
}) {
  return (
    <ColumnShell
      variant="overlay"
      count={tasks.length}
      title={<h2 className="truncate text-sm font-semibold text-fg">{column.title}</h2>}
      actions={<span className="h-8 w-8" />}
      footer={<div className="h-12" />}
    >
      {tasks.map((task) => (
        <TaskCardView key={task.id} task={task} today={today} />
      ))}
    </ColumnShell>
  );
}

export default ColumnContainer;

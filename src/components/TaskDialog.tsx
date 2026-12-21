import { useEffect, useId, useRef } from "react";
import { Trash2, X } from "lucide-react";
import { Column, Id, PRIORITIES, Priority, Task } from "../types";
import { PRIORITY_LABEL } from "../lib/priority";

interface Props {
  task: Task | null;
  columns: Column[];
  onChange: (id: Id, patch: Partial<Omit<Task, "id">>) => void;
  onDelete: (id: Id) => void;
  onClose: () => void;
}

/** Edits apply immediately (like Linear/Notion), so closing never loses work. */
function TaskDialog({ task, columns, onChange, onDelete, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const open = task !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Skip on touch so the on-screen keyboard doesn't cover the dialog.
      if (window.matchMedia("(pointer: fine)").matches) {
        const title = titleRef.current;
        title?.focus();
        title?.setSelectionRange(title.value.length, title.value.length);
      }
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[min(36rem,calc(100vw-1.5rem))] max-w-none animate-pop-in overflow-visible rounded-xl border-0 bg-surface p-0 text-fg shadow-popover backdrop:animate-fade-in max-sm:mb-0 max-sm:w-full max-sm:rounded-b-none"
    >
      {task && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 id={titleId} className="text-sm font-medium text-muted">
              Task details
            </h2>
            <button type="button" onClick={onClose} className="icon-btn" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div>
              <label htmlFor={`${titleId}-title`} className="sr-only">
                Title
              </label>
              <textarea
                ref={titleRef}
                id={`${titleId}-title`}
                value={task.title}
                rows={1}
                placeholder="Task title"
                onChange={(e) => onChange(task.id, { title: e.target.value.replace(/\n/g, " ") })}
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                className="max-h-32 w-full resize-none bg-transparent text-lg font-semibold leading-snug text-fg placeholder:text-subtle focus:outline-none [field-sizing:content]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor={`${titleId}-status`} className="label">
                  Status
                </label>
                <select
                  id={`${titleId}-status`}
                  value={task.columnId}
                  onChange={(e) => onChange(task.id, { columnId: e.target.value })}
                  className="field py-1.5"
                >
                  {columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${titleId}-priority`} className="label">
                  Priority
                </label>
                <select
                  id={`${titleId}-priority`}
                  value={task.priority}
                  onChange={(e) => onChange(task.id, { priority: e.target.value as Priority })}
                  className="field py-1.5"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABEL[p]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${titleId}-due`} className="label">
                  Due date
                </label>
                <input
                  id={`${titleId}-due`}
                  type="date"
                  value={task.dueDate ?? ""}
                  onChange={(e) => onChange(task.id, { dueDate: e.target.value || null })}
                  className="field py-1.5"
                />
              </div>
            </div>

            <div>
              <label htmlFor={`${titleId}-description`} className="label">
                Description
              </label>
              <textarea
                id={`${titleId}-description`}
                value={task.description}
                rows={5}
                placeholder="Add more detail…"
                onChange={(e) => onChange(task.id, { description: e.target.value })}
                className="field min-h-[7.5rem] resize-y leading-relaxed"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-line px-5 py-3">
            <button type="button" onClick={() => onDelete(task.id)} className="btn-danger -ml-2">
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
            <span className="ml-auto hidden text-xs text-subtle sm:inline">
              Changes save automatically · Esc to close
            </span>
            <button type="button" onClick={onClose} className="btn-primary max-sm:ml-auto">
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

export default TaskDialog;

import { X } from "lucide-react";
import { ToastData } from "../hooks/useToast";
import { cn } from "../lib/cn";

interface Props {
  toast: ToastData | null;
  onDismiss: () => void;
}

function Toast({ toast, onDismiss }: Props) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none">
      {toast && (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-slide-up items-center gap-3 rounded-lg py-2 pl-4 pr-2 text-sm shadow-popover",
            toast.tone === "error"
              ? "bg-danger text-white"
              : "bg-fg text-canvas"
          )}
        >
          <span className="truncate">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                onDismiss();
              }}
              className="shrink-0 rounded-md px-2 py-1 font-semibold text-indigo-300 transition-colors hover:bg-canvas/10 dark:text-indigo-600"
            >
              {toast.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="shrink-0 rounded-md p-1 opacity-70 transition hover:bg-canvas/10 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default Toast;

import { useEffect, useRef } from "react";
import {
  Download,
  Eraser,
  MoreHorizontal,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { PRIORITIES, Priority } from "../types";
import { cn } from "../lib/cn";
import Menu from "./Menu";
import { PRIORITY_LABEL } from "../lib/priority";

export type PriorityFilter = Priority | "all";

interface Props {
  taskCount: number;
  query: string;
  onQueryChange: (q: string) => void;
  priority: PriorityFilter;
  onPriorityChange: (p: PriorityFilter) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
  onClear: () => void;
}

function Header({
  taskCount,
  query,
  onQueryChange,
  priority,
  onPriorityChange,
  theme,
  onToggleTheme,
  onExport,
  onImport,
  onReset,
  onClear,
}: Props) {
  const searchRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable], dialog")) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="relative z-20 shrink-0 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 px-4 py-3 sm:flex-nowrap sm:px-6">
        <div className="mr-auto flex min-w-0 items-center gap-2.5">
          <Logo />
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold leading-tight tracking-tight">Kanban</h1>
            <p className="text-xs leading-tight text-muted">
              {taskCount} {taskCount === 1 ? "task" : "tasks"} · saved in this browser
            </p>
          </div>
        </div>

        <div className="order-last flex w-full items-center gap-2 sm:order-none sm:w-auto">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  onQueryChange("");
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search tasks"
              aria-label="Search tasks"
              className="field h-9 py-0 pl-8 pr-8 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  onQueryChange("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-fg/5 hover:text-fg"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-sans text-[11px] text-subtle sm:block">
                /
              </kbd>
            )}
          </div>
          <select
            value={priority}
            onChange={(e) => onPriorityChange(e.target.value as PriorityFilter)}
            aria-label="Filter by priority"
            className={cn(
              "field h-9 w-auto py-0 pr-8",
              priority !== "all" && "border-accent/60 text-accent"
            )}
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="icon-btn h-9 w-9"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title={theme === "dark" ? "Light theme" : "Dark theme"}
        >
          {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>

        <Menu
          label="Board options"
          icon={<MoreHorizontal className="h-[18px] w-[18px]" />}
          triggerClassName="h-9 w-9"
          items={[
            { label: "Export as JSON", icon: <Download className="h-4 w-4" />, onSelect: onExport },
            {
              label: "Import JSON…",
              icon: <Upload className="h-4 w-4" />,
              onSelect: () => fileRef.current?.click(),
            },
            "separator",
            { label: "Reset to sample board", icon: <RotateCcw className="h-4 w-4" />, onSelect: onReset },
            { label: "Clear board", icon: <Eraser className="h-4 w-4" />, onSelect: onClear, danger: true },
          ]}
        />
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImport(file);
            e.target.value = "";
          }}
        />
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-accent" />
      <rect x="6.5" y="7" width="5" height="18" rx="1.75" className="fill-accent-fg" />
      <rect x="13.5" y="7" width="5" height="12" rx="1.75" className="fill-accent-fg" fillOpacity=".85" />
      <rect x="20.5" y="7" width="5" height="7" rx="1.75" className="fill-accent-fg" fillOpacity=".7" />
    </svg>
  );
}

export default Header;

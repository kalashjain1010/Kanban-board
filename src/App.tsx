import { useState } from "react";
import { Board, Id } from "./types";
import { useBoard } from "./hooks/useBoard";
import { useTheme } from "./hooks/useTheme";
import { useToast } from "./hooks/useToast";
import { createSampleBoard } from "./lib/sampleData";
import { parseBoard, serializeBoard } from "./lib/storage";
import { todayISO } from "./lib/date";
import Header, { PriorityFilter } from "./components/Header";
import KanbanBoard from "./components/KanbanBoard";
import TaskDialog from "./components/TaskDialog";
import Toast from "./components/Toast";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function App() {
  const { theme, toggle } = useTheme();
  const api = useBoard();
  const { board } = api;
  const { toast, showToast, dismissToast } = useToast();

  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<PriorityFilter>("all");
  const [openTaskId, setOpenTaskId] = useState<Id | null>(null);
  const openTask = board.tasks.find((t) => t.id === openTaskId) ?? null;

  function replaceBoard(next: Board, message: string) {
    const previous = board;
    api.setBoard(next);
    showToast({ message, action: { label: "Undo", onClick: () => api.setBoard(previous) } });
  }

  function deleteColumn(id: Id) {
    const deleted = api.deleteColumn(id);
    if (!deleted) return;
    const extra = deleted.tasks.length ? ` and ${plural(deleted.tasks.length, "task")}` : "";
    showToast({
      message: `Deleted “${deleted.column.title}”${extra}`,
      action: { label: "Undo", onClick: () => api.restoreColumn(deleted) },
    });
  }

  function deleteTask(id: Id) {
    const deleted = api.deleteTask(id);
    setOpenTaskId(null);
    if (!deleted) return;
    showToast({
      message: `Deleted “${deleted.task.title.trim() || "Untitled"}”`,
      action: { label: "Undo", onClick: () => api.restoreTask(deleted) },
    });
  }

  function exportBoard() {
    const blob = new Blob([serializeBoard(board)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kanban-board-${todayISO()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast({ message: `Exported ${plural(board.tasks.length, "task")}` });
  }

  async function importBoard(file: File) {
    let parsed: Board | null = null;
    try {
      parsed = parseBoard(JSON.parse(await file.text()));
    } catch {
      parsed = null;
    }
    if (!parsed) {
      showToast({ message: "That file isn't a valid board export", tone: "error" });
      return;
    }
    replaceBoard(
      parsed,
      `Imported ${plural(parsed.columns.length, "column")} and ${plural(parsed.tasks.length, "task")}`
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Header
        taskCount={board.tasks.length}
        query={query}
        onQueryChange={setQuery}
        priority={priority}
        onPriorityChange={setPriority}
        theme={theme}
        onToggleTheme={toggle}
        onExport={exportBoard}
        onImport={(file) => void importBoard(file)}
        onReset={() => replaceBoard(createSampleBoard(), "Board reset to sample data")}
        onClear={() => replaceBoard({ columns: [], tasks: [] }, "Board cleared")}
      />
      <main className="min-h-0 flex-1">
        <KanbanBoard
          board={board}
          setColumns={api.setColumns}
          setTasks={api.setTasks}
          addColumn={api.addColumn}
          renameColumn={api.renameColumn}
          addTask={api.addTask}
          query={query}
          priority={priority}
          onOpenTask={setOpenTaskId}
          onDeleteColumn={deleteColumn}
          onLoadSample={() => api.setBoard(createSampleBoard())}
        />
      </main>
      <TaskDialog
        task={openTask}
        columns={board.columns}
        onChange={api.updateTask}
        onDelete={deleteTask}
        onClose={() => setOpenTaskId(null)}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default App;

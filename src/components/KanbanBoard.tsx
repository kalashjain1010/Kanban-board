import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Active,
  Announcements,
  CollisionDetection,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  DropAnimation,
  DroppableContainer,
  KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  Over,
  TouchSensor,
  UniqueIdentifier,
  closestCenter,
  defaultDropAnimationSideEffects,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { LayoutGrid } from "lucide-react";
import { Board, Column, Id, Task } from "../types";
import { matchesFilter, moveColumn, moveTaskOverTask, moveTaskToColumn } from "../lib/board";
import { todayISO } from "../lib/date";
import { BoardApi } from "../hooks/useBoard";
import AddColumn from "./AddColumn";
import ColumnContainer, { ColumnOverlay } from "./ColumnContainer";
import { PriorityFilter } from "./Header";
import { TaskCardView } from "./TaskCard";

type DragItemType = "Task" | "Column";

const itemType = (item: Pick<Active, "data"> | null | undefined) =>
  item?.data.current?.type as DragItemType | undefined;

const collisionDetection: CollisionDetection = (args) => {
  if (itemType(args.active) === "Column") {
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((c) => itemType(c) === "Column"),
    });
  }
  const pointerHits = pointerWithin(args);
  const hits = pointerHits.length > 0 ? pointerHits : rectIntersection(args);
  const typeOf = (id: unknown) => itemType(args.droppableContainers.find((c) => c.id === id));
  // A task inside a column overlaps both; prefer the task for precise ordering.
  const taskHit = hits.find((h) => typeOf(h.id) === "Task");
  return taskHit ? [taskHit] : hits.slice(0, 1);
};

/**
 * Columns are droppables too, and a column's edge sits just outside its own
 * cards, so the stock getter would "move" a task into the column it's already
 * in. Restrict candidates to tasks and empty columns (or to columns when a
 * column is dragged).
 */
function createKeyboardCoordinates(board: Board): KeyboardCoordinateGetter {
  return (event, args) => {
    const { active, droppableContainers } = args.context;
    const activeIsColumn = itemType(active) === "Column";
    const activeTask = board.tasks.find((t) => t.id === active?.id);

    const keep = (container: DroppableContainer) => {
      if (container.id === active?.id) return true;
      const type = itemType(container);
      if (activeIsColumn) return type === "Column";
      if (type === "Task") return true;
      return (
        type === "Column" &&
        container.id !== activeTask?.columnId &&
        !board.tasks.some((t) => t.columnId === container.id && t.id !== active?.id)
      );
    };

    const filtered = new Map([...droppableContainers].filter(([, c]) => keep(c)));
    const view = Object.assign(filtered, {
      getEnabled: () => [...filtered.values()].filter((c) => !c.disabled),
      getNodeFor: (id: UniqueIdentifier) => filtered.get(id)?.node.current,
    }) as unknown as typeof droppableContainers;

    return sortableKeyboardCoordinates(event, {
      ...args,
      context: { ...args.context, droppableContainers: view },
    });
  };
}

const screenReaderInstructions = {
  draggable:
    "Press Enter to open a task or rename a column. Press Space to pick it up, use the arrow keys to move it, then press Space to drop it or Escape to cancel.",
};

function usePrefersReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

type Props = Pick<
  BoardApi,
  "board" | "setColumns" | "setTasks" | "addColumn" | "renameColumn" | "addTask"
> & {
  query: string;
  priority: PriorityFilter;
  onOpenTask: (id: Id) => void;
  onDeleteColumn: (id: Id) => void;
  onLoadSample: () => void;
};

function KanbanBoard({
  board,
  setColumns,
  setTasks,
  addColumn,
  renameColumn,
  addTask,
  query,
  priority,
  onOpenTask,
  onDeleteColumn,
  onLoadSample,
}: Props) {
  const today = todayISO();
  const reducedMotion = usePrefersReducedMotion();
  const filtering = query.trim() !== "" || priority !== "all";

  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<Id | null>(null);
  const tasksBeforeDrag = useRef<Task[] | null>(null);

  const activeTask = activeTaskId
    ? board.tasks.find((t) => t.id === activeTaskId) ?? null
    : null;

  const byColumn = useMemo(() => {
    const map = new Map<Id, { all: Task[]; visible: Task[] }>();
    for (const col of board.columns) map.set(col.id, { all: [], visible: [] });
    for (const task of board.tasks) {
      const entry = map.get(task.columnId);
      if (!entry) continue;
      entry.all.push(task);
      if (task.id === activeTaskId || matchesFilter(task, query, priority)) {
        entry.visible.push(task);
      }
    }
    return map;
  }, [board.columns, board.tasks, query, priority, activeTaskId]);

  const columnIds = useMemo(() => board.columns.map((c) => c.id), [board.columns]);

  // The keyboard sensor keeps the getter from drag start, so it reads the live board through a ref.
  const boardRef = useRef(board);
  useLayoutEffect(() => {
    boardRef.current = board;
  }, [board]);
  const keyboardCoordinates = useCallback<KeyboardCoordinateGetter>(
    (event, args) => createKeyboardCoordinates(boardRef.current)(event, args),
    []
  );

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      // Enter is reserved for opening tasks / renaming columns.
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    })
  );

  const dropAnimation: DropAnimation | null = reducedMotion
    ? null
    : {
        duration: 180,
        easing: "cubic-bezier(0.2, 0, 0, 1)",
        sideEffects: defaultDropAnimationSideEffects({
          styles: { active: { opacity: "0.4" } },
        }),
      };

  const announcements = buildAnnouncements(board);

  function onDragStart({ active }: DragStartEvent) {
    const data = active.data.current;
    if (data?.type === "Column") {
      setActiveColumn(data.column as Column);
    } else if (data?.type === "Task") {
      tasksBeforeDrag.current = board.tasks;
      setActiveTaskId(String(active.id));
    }
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over || active.id === over.id) return;
    if (itemType(active) !== "Task") return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const overType = itemType(over);

    if (overType === "Task") {
      setTasks((tasks) => moveTaskOverTask(tasks, activeId, overId));
    } else if (overType === "Column") {
      setTasks((tasks) => moveTaskToColumn(tasks, activeId, overId));
    }
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (over && itemType(active) === "Column") {
      setColumns((cols) => moveColumn(cols, String(active.id), String(over.id)));
    }
    resetDrag();
  }

  function onDragCancel() {
    const snapshot = tasksBeforeDrag.current;
    if (snapshot) setTasks(() => snapshot);
    resetDrag();
  }

  function resetDrag() {
    setActiveColumn(null);
    setActiveTaskId(null);
    tasksBeforeDrag.current = null;
  }

  if (board.columns.length === 0) {
    return <EmptyBoard onAddColumn={addColumn} onLoadSample={onLoadSample} />;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
      accessibility={{ announcements, screenReaderInstructions }}
    >
      <div className="h-full snap-x snap-mandatory scroll-px-4 overflow-x-auto overflow-y-hidden sm:snap-none">
        <div className="flex h-full w-max items-start gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
          <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            {board.columns.map((col) => {
              const entry = byColumn.get(col.id) ?? { all: [], visible: [] };
              return (
                <ColumnContainer
                  key={col.id}
                  column={col}
                  tasks={entry.visible}
                  totalCount={entry.all.length}
                  filtering={filtering}
                  today={today}
                  isDropTarget={activeTask?.columnId === col.id}
                  isTaskDragging={activeTask !== null}
                  onOpenTask={onOpenTask}
                  onRename={renameColumn}
                  onDelete={onDeleteColumn}
                  onAddTask={addTask}
                />
              );
            })}
          </SortableContext>
          <AddColumn onAdd={addColumn} />
        </div>
      </div>

      {createPortal(
        <DragOverlay dropAnimation={dropAnimation}>
          {/* The wrapper is what dnd-kit measures; the tilted card inside would
              skew the collision rect and break keyboard moves between columns. */}
          {activeColumn ? (
            <div>
              <ColumnOverlay
                column={activeColumn}
                tasks={byColumn.get(activeColumn.id)?.visible ?? []}
                today={today}
              />
            </div>
          ) : activeTask ? (
            <div>
              <TaskCardView task={activeTask} today={today} variant="overlay" />
            </div>
          ) : null}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  );
}

function buildAnnouncements(board: Board): Announcements {
  const columnTitle = (id: Id) => board.columns.find((c) => c.id === id)?.title ?? "a column";
  const taskTitle = (id: Id) =>
    board.tasks.find((t) => t.id === id)?.title.trim() || "Untitled task";

  const describe = (item: Active | Over) => {
    if (itemType(item) === "Column") return `column ${columnTitle(String(item.id))}`;
    return `task ${taskTitle(String(item.id))}`;
  };

  const target = (active: Active, over: Over) => {
    const overType = itemType(over);
    if (itemType(active) === "Column") {
      const index = board.columns.findIndex((c) => c.id === over.id);
      return `position ${index + 1} of ${board.columns.length}`;
    }
    if (overType === "Column") return `column ${columnTitle(String(over.id))}`;
    if (over.id === active.id) {
      const task = board.tasks.find((t) => t.id === active.id);
      if (task) {
        const siblings = board.tasks.filter((t) => t.columnId === task.columnId);
        const position = siblings.findIndex((t) => t.id === task.id) + 1;
        return `position ${position} of ${siblings.length} in column ${columnTitle(task.columnId)}`;
      }
    }
    const overTask = board.tasks.find((t) => t.id === over.id);
    return overTask
      ? `${describe(over)} in column ${columnTitle(overTask.columnId)}`
      : describe(over);
  };

  return {
    onDragStart: ({ active }) => `Picked up ${describe(active)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${describe(active)} is over ${target(active, over)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Dropped ${describe(active)} at ${target(active, over)}.`
        : `Dropped ${describe(active)}.`,
    onDragCancel: ({ active }) =>
      `Cancelled. ${describe(active)} returned to its original position.`,
  };
}

function EmptyBoard({
  onAddColumn,
  onLoadSample,
}: {
  onAddColumn: (title: string) => void;
  onLoadSample: () => void;
}) {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="flex max-w-sm flex-col items-center text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <LayoutGrid className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold">Your board is empty</h2>
        <p className="mt-1 text-sm text-muted">
          Add a column like “To do” to start organizing tasks, or start from the sample board.
        </p>
        <div className="mt-5 flex w-full flex-col items-center gap-3 [&>*]:mx-auto">
          <AddColumn onAdd={onAddColumn} />
          <button type="button" onClick={onLoadSample} className="btn-ghost">
            Load sample board
          </button>
        </div>
      </div>
    </div>
  );
}

export default KanbanBoard;

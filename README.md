# Kanban Board

A fast, keyboard-friendly Kanban board built with React, TypeScript, Tailwind CSS and [dnd-kit](https://dndkit.com/). No account and no backend: your board lives in your browser.

**Live demo:** https://kanban-board-neon-ten.vercel.app

![Board in light mode](docs/screenshots/after-desktop-board.png)

| Task details | Dark mode | Mobile |
| --- | --- | --- |
| ![Task details dialog](docs/screenshots/after-desktop-editing.png) | ![Board in dark mode](docs/screenshots/after-desktop-board-dark.png) | ![Board on a phone](docs/screenshots/after-mobile-board.png) |

## Features

- **Tasks with details**: title, description, priority (low to urgent) and due date. Cards show a priority badge and a due-date chip that turns amber on the due date and red once the task is overdue.
- **Drag and drop** for tasks (within and between columns, including empty ones) and for columns, with a mouse, touch (press and hold) or the keyboard. Screen readers get spoken announcements.
- **Search and filter**: press <kbd>/</kbd> to search titles and descriptions, and filter by priority. Column counts show how many tasks match.
- **Undo** after deleting a task or column, resetting the board or clearing it.
- **Export and import** the board as JSON, reset it to the sample board, or clear it.
- **Light and dark themes**: follows your system setting by default; the toggle remembers your choice.
- **Responsive**: columns snap into place when you swipe on a phone, and the task dialog opens as a bottom sheet.
- **Accessible**: visible focus rings, labelled controls, a keyboard-navigable menu, and reduced motion when the OS asks for it.

## Keyboard shortcuts

| Action | Keys |
| --- | --- |
| Focus search | <kbd>/</kbd> (<kbd>Esc</kbd> clears it) |
| Open a task | Focus the card, press <kbd>Enter</kbd> |
| Rename a column | Focus the column header, press <kbd>Enter</kbd> (<kbd>Esc</kbd> cancels) |
| Move a task or column | Focus it, press <kbd>Space</kbd> to pick it up, use the arrow keys, press <kbd>Space</kbd> to drop (<kbd>Esc</kbd> cancels) |
| Add a task | "Add task" at the bottom of a column; <kbd>Enter</kbd> adds and keeps the composer open for the next one |
| Close the task dialog | <kbd>Esc</kbd> (edits save automatically) |

## Data and persistence

The board is saved to `localStorage` under `kanban-board:v2` as a versioned JSON document:

```json
{
  "version": 2,
  "columns": [{ "id": "…", "title": "To do" }],
  "tasks": [
    {
      "id": "…",
      "columnId": "…",
      "title": "Write release notes",
      "description": "",
      "priority": "medium",
      "dueDate": "2026-12-24"
    }
  ]
}
```

Boards saved by older versions of the app (the `kanban-board:columns` and `kanban-board:tasks` keys) are migrated automatically on first load. Imported files go through the same validation: unknown fields are dropped, tasks pointing at missing columns are discarded, and files from a newer schema version are rejected rather than silently mangled.

## Tech stack

- React 19 + TypeScript, built with Vite 8; oxlint for linting
- Tailwind CSS with CSS-variable design tokens for theming
- `@dnd-kit/core` and `@dnd-kit/sortable`
- Inter (via `@fontsource-variable/inter`) and `lucide-react` icons
- Vitest for unit tests

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev       # start the dev server
npm test          # run unit tests (storage/migration, reordering, dates)
npm run lint      # oxlint
npm run build     # type-check and build to dist/
npm run preview   # serve the production build
```

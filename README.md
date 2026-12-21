# Kanban Board

A drag-and-drop Kanban board built with React, TypeScript and [dnd-kit](https://dndkit.com/).

**Live demo:** https://kanban-board-neon-ten.vercel.app

## Features

- Add, rename and delete columns
- Add, edit and delete tasks
- Drag tasks within a column or between columns, and drag columns to reorder them
- Mouse, touch (press and hold) and keyboard drag support
- Board state is saved to `localStorage`, so it survives a page refresh

## Usage

| Action | How |
| --- | --- |
| Rename a column | Click its title, type, then press <kbd>Enter</kbd> or click away |
| Edit a task | Click the task, type, then press <kbd>Shift</kbd>+<kbd>Enter</kbd> or click away |
| Delete a task | Hover the task (or tab to it) and use the trash button |
| Drag with the keyboard | Focus a task or column header, press <kbd>Space</kbd> to pick it up, move with the arrow keys, press <kbd>Space</kbd> to drop (<kbd>Esc</kbd> cancels) |

To reset the board to the sample data, clear the site's `localStorage` (the `kanban-board:*` keys).

## Tech stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- `@dnd-kit/core` and `@dnd-kit/sortable`

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check and build to dist/
npm run preview   # serve the production build
npm run lint
```

import { useState } from "react";
import { Plus } from "lucide-react";

function AddColumn({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  const close = () => {
    setValue("");
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 w-[calc(100vw-3rem)] max-w-[20rem] shrink-0 snap-center items-center gap-2 rounded-xl border border-dashed border-line-strong px-3 text-sm font-medium text-muted transition-colors hover:border-accent/50 hover:bg-accent-soft/40 hover:text-fg sm:w-72"
      >
        <Plus className="h-4 w-4" />
        Add column
      </button>
    );
  }

  return (
    <form
      className="w-[calc(100vw-3rem)] max-w-[20rem] shrink-0 snap-center rounded-xl bg-column p-2 sm:w-72"
      onSubmit={(e) => {
        e.preventDefault();
        const title = value.trim();
        if (!title) return;
        onAdd(title);
        close();
      }}
    >
      <input
        autoFocus
        value={value}
        maxLength={60}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && close()}
        onBlur={() => !value.trim() && close()}
        placeholder="Column name"
        aria-label="New column name"
        className="field"
      />
      <div className="mt-2 flex gap-1.5">
        <button type="submit" className="btn-primary" disabled={!value.trim()}>
          Add column
        </button>
        <button type="button" className="btn-ghost" onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default AddColumn;

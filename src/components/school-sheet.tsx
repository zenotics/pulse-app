import { useEffect, useState } from "react";
import { Sheet } from "@/components/sheet";
import { todayKey } from "@/lib/habits";
import type { SchoolDraft, SchoolTask } from "@/lib/school";

export function SchoolSheet({
  open,
  task,
  onOpenChange,
  onSave,
  onDelete,
}: {
  open: boolean;
  task?: SchoolTask;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: SchoolDraft) => void;
  onDelete?: () => void;
}) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [due, setDue] = useState(todayKey());
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const canSave = title.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(due);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setSubject(task?.subject ?? "");
    setDue(task?.due ?? todayKey());
    setNote(task?.note ?? "");
    setConfirming(false);
  }, [open, task]);

  const save = () => {
    if (!canSave) return;
    onSave({ title, subject, due, note });
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      label={task ? "Edit school task" : "School task"}
      description="Class, what is due, and when."
      footer={
        <button
          type="button"
          disabled={!canSave}
          onClick={save}
          className="h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral disabled:opacity-40"
        >
          {task ? "Save" : "Add task"}
        </button>
      }
    >
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Task</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Read chapter 4"
            maxLength={80}
            className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
          />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Class</span>
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Biology"
            maxLength={40}
            className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
          />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Due</span>
          <input
            type="date"
            value={due}
            onChange={(event) => {
              if (event.target.value) setDue(event.target.value);
            }}
            className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
          />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Note</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Pages, rubric, or what to turn in."
            maxLength={500}
            rows={3}
            className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-fg outline-none"
          />
        </label>
        {task && onDelete ? (
          confirming ? (
            <div className="grid gap-2">
              <button type="button" onClick={onDelete} className="h-12 rounded-full bg-coral text-sm font-semibold text-on-coral">
                Delete task
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="h-11 text-sm font-medium text-muted">
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="h-11 text-sm font-medium text-coral">
              Delete task
            </button>
          )
        ) : null}
      </form>
    </Sheet>
  );
}

import { useEffect, useState } from "react";
import { Sheet } from "@/components/sheet";
import { todayKey } from "@/lib/habits";
import type { WorkEntry } from "@/lib/work-log";

export function WorkSheet({
  open,
  entry,
  onOpenChange,
  onSave,
  onDelete,
}: {
  open: boolean;
  entry?: WorkEntry;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: { date: string; title: string; minutes: number; note: string }) => void;
  onDelete?: () => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayKey());
  const [hours, setHours] = useState(0);
  const [mins, setMins] = useState(30);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) return;
    const minutes = entry?.minutes ?? 30;
    setTitle(entry?.title ?? "");
    setDate(entry?.date ?? todayKey());
    setHours(Math.min(24, Math.floor(minutes / 60)));
    setMins(minutes >= 24 * 60 ? 0 : minutes % 60);
    setNote(entry?.note ?? "");
    setConfirming(false);
  }, [open, entry]);

  const total = Math.min(24 * 60, hours * 60 + (hours >= 24 ? 0 : mins));
  const canSave = title.trim().length > 0 && total > 0 && date <= todayKey();

  const save = () => {
    if (!canSave) return;
    onSave({ date, title, minutes: total, note });
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      label={entry ? "Edit work" : "Log work"}
      description="What you did, and how long it took."
      footer={
        <button
          type="button"
          disabled={!canSave}
          onClick={save}
          className="h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral disabled:opacity-40"
        >
          {entry ? "Save" : "Add to log"}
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
          <span className="text-sm font-medium text-muted">What</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Client proposal, deep work…"
            maxLength={80}
            autoFocus
            className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
          />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Date</span>
          <input
            type="date"
            value={date}
            max={todayKey()}
            onChange={(event) => setDate(event.target.value)}
            className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
          />
        </label>
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium text-muted">Duration</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-2">
              <span className="text-xs text-faint">Hours</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={24}
                value={hours}
                onChange={(event) => setHours(clamp(event.target.value, 0, 24))}
                className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none tabular-nums"
              />
            </label>
            <label className="grid gap-2">
              <span className="text-xs text-faint">Minutes</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                value={hours >= 24 ? 0 : mins}
                disabled={hours >= 24}
                onChange={(event) => setMins(clamp(event.target.value, 0, 59))}
                className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none tabular-nums disabled:opacity-40"
              />
            </label>
          </div>
        </fieldset>
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Note</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Optional"
            maxLength={500}
            rows={3}
            className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-fg outline-none"
          />
        </label>
        {entry && onDelete ? (
          confirming ? (
            <div className="grid gap-2 rounded-2xl border border-line p-4">
              <p className="text-sm text-pretty text-muted">Remove this block from your log?</p>
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  onOpenChange(false);
                }}
                className="h-12 rounded-full bg-coral text-sm font-semibold text-on-coral"
              >
                Delete entry
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="h-11 text-sm font-medium text-muted">
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="h-12 text-sm font-medium text-coral">
              Delete entry
            </button>
          )
        ) : null}
      </form>
    </Sheet>
  );
}

function clamp(value: string, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return min;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

import { useEffect, useState } from "react";
import { Sheet } from "@/components/sheet";
import { todayKey } from "@/lib/habits";
import { formatDuration } from "@/lib/work-log";
import { QUALITY, formatTime, sleepMinutes, type SleepEntry, type SleepQuality } from "@/lib/sleep";
import { cn } from "@/lib/cn";

export function SleepSheet({
  open,
  entry,
  onOpenChange,
  onSave,
  onDelete,
}: {
  open: boolean;
  entry?: SleepEntry;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: {
    date: string;
    bed: string;
    wake: string;
    minutes: number;
    quality: SleepQuality | null;
    note: string;
  }) => void;
  onDelete?: () => void;
}) {
  const [date, setDate] = useState(todayKey());
  const [bed, setBed] = useState("23:00");
  const [wake, setWake] = useState("07:00");
  const [minutes, setMinutes] = useState(8 * 60);
  const [quality, setQuality] = useState<SleepQuality | null>(null);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) return;
    const nextBed = entry?.bed ?? "23:00";
    const nextWake = entry?.wake ?? "07:00";
    setDate(entry?.date ?? todayKey());
    setBed(nextBed);
    setWake(nextWake);
    setMinutes(entry?.minutes && entry.minutes > 0 ? entry.minutes : sleepMinutes(nextBed, nextWake));
    setQuality(entry?.quality ?? null);
    setNote(entry?.note ?? "");
    setConfirming(false);
  }, [open, entry]);

  const canSave = minutes > 0 && date <= todayKey();

  const save = () => {
    if (!canSave) return;
    onSave({ date, bed, wake, minutes, quality, note });
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      label={entry ? "Edit night" : "Log sleep"}
      description="The morning you woke up, and the times you were in bed."
      footer={
        <button
          type="button"
          disabled={!canSave}
          onClick={save}
          className="h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral disabled:opacity-40"
        >
          {entry ? "Save" : "Add night"}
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
          <span className="text-sm font-medium text-muted">Woke up</span>
          <input
            type="date"
            value={date}
            max={todayKey()}
            onChange={(event) => setDate(event.target.value)}
            className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-2">
            <span className="text-sm font-medium text-muted">Bedtime</span>
            <input
              type="time"
              value={bed}
              onChange={(event) => {
                const next = event.target.value;
                setBed(next);
                setMinutes(sleepMinutes(next, wake));
              }}
              className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium text-muted">Wake</span>
            <input
              type="time"
              value={wake}
              onChange={(event) => {
                const next = event.target.value;
                setWake(next);
                setMinutes(sleepMinutes(bed, next));
              }}
              className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
            />
          </label>
        </div>
        <p className={cn("text-sm font-medium tabular-nums", minutes > 0 ? "text-coral" : "text-faint")}>
          {minutes > 0
            ? `${formatDuration(minutes)} · ${formatTime(bed)} – ${formatTime(wake)}`
            : "Bedtime and wake time are the same."}
        </p>
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium text-muted">How did you sleep?</legend>
          <div className="grid grid-cols-5 gap-2">
            {QUALITY.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={quality === item.value}
                onClick={() => setQuality(quality === item.value ? null : item.value)}
                className={cn(
                  "h-12 rounded-2xl border text-xs font-medium",
                  quality === item.value ? "border-coral bg-pill text-coral" : "border-line text-muted",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Note</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Woke up once, slept through…"
            maxLength={500}
            rows={3}
            className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-fg outline-none"
          />
        </label>
        {entry && onDelete ? (
          confirming ? (
            <div className="grid gap-2 rounded-2xl border border-line p-4">
              <p className="text-sm text-pretty text-muted">Remove this night from your log?</p>
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  onOpenChange(false);
                }}
                className="h-12 rounded-full bg-coral text-sm font-semibold text-on-coral"
              >
                Delete night
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="h-11 text-sm font-medium text-muted">
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="h-12 text-sm font-medium text-coral">
              Delete night
            </button>
          )
        ) : null}
      </form>
    </Sheet>
  );
}

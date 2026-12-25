import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Sheet } from "@/components/sheet";
import { ICON_CHOICES, HabitGlyph } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { HabitDraft } from "@/lib/habit-store";
import type { Habit, Schedule } from "@/lib/habits";

type Mode = "daily" | "weekdays" | "weekends" | "custom" | "times";

type Draft = {
  name: string;
  description: string;
  icon: string;
  mode: Mode;
  days: number[];
  perWeek: number;
};

const MODES: { id: Mode; label: string }[] = [
  { id: "daily", label: "Every day" },
  { id: "weekdays", label: "Weekdays" },
  { id: "weekends", label: "Weekends" },
  { id: "custom", label: "Specific days" },
  { id: "times", label: "Weekly goal" },
];

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function fromHabit(habit?: Habit): Draft {
  const base: Draft = {
    name: habit?.name ?? "",
    description: habit?.description ?? "",
    icon: habit?.icon ?? "activity",
    mode: "daily",
    days: [1, 3, 5],
    perWeek: 3,
  };
  if (!habit) return base;
  const schedule = habit.schedule;
  if (schedule.kind === "custom") return { ...base, mode: "custom", days: schedule.days };
  if (schedule.kind === "times") return { ...base, mode: "times", perWeek: schedule.perWeek };
  return { ...base, mode: schedule.kind };
}

function toSchedule(draft: Draft): Schedule {
  if (draft.mode === "custom") return { kind: "custom", days: draft.days };
  if (draft.mode === "times") return { kind: "times", perWeek: draft.perWeek };
  return { kind: draft.mode };
}

export function HabitSheet({
  open,
  habit,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  habit?: Habit;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: HabitDraft) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => fromHabit(habit));

  useEffect(() => {
    if (open) setDraft(fromHabit(habit));
  }, [open, habit]);

  const canSave = draft.name.trim().length > 0 && (draft.mode !== "custom" || draft.days.length > 0);

  const save = () => {
    if (!canSave) return;
    onSave({
      name: draft.name,
      description: draft.description,
      icon: draft.icon,
      schedule: toSchedule(draft),
    });
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      label={habit ? "Edit habit" : "New habit"}
      description="Name it, pick a rhythm, and keep showing up."
      footer={
        <button
          type="button"
          disabled={!canSave}
          onClick={save}
          className="h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral disabled:opacity-40"
        >
          {habit ? "Save" : "Add habit"}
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
          <span className="text-sm font-medium text-muted">Name</span>
          <input
            value={draft.name}
            onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
            placeholder="Meditation"
            maxLength={40}
            autoFocus
            className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
          />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-medium text-muted">Description</span>
          <textarea
            value={draft.description}
            onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
            placeholder="Optional — why this matters"
            maxLength={180}
            rows={3}
            className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-fg outline-none"
          />
        </label>
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium text-muted">Icon</legend>
          <div className="grid grid-cols-5 gap-2">
            {ICON_CHOICES.map((choice) => {
              const selected = draft.icon === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  aria-label={choice.label}
                  aria-pressed={selected}
                  onClick={() => setDraft((prev) => ({ ...prev, icon: choice.id }))}
                  className={cn(
                    "grid h-12 place-items-center rounded-2xl",
                    selected ? "bg-icon text-coral ring-2 ring-coral" : "bg-surface-2 text-muted",
                  )}
                >
                  <HabitGlyph name={choice.id} className="size-5" />
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium text-muted">Repeat</legend>
          <div className="grid gap-2">
            {MODES.map((mode) => {
              const selected = draft.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setDraft((prev) => ({ ...prev, mode: mode.id }))}
                  className={cn(
                    "h-12 rounded-2xl border px-4 text-left text-sm font-medium",
                    selected ? "border-coral bg-pill text-coral" : "border-line text-fg",
                  )}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
          {draft.mode === "custom" ? (
            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {DAY_ORDER.map((day) => {
                const selected = draft.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-label={DAY_FULL[day]}
                    aria-pressed={selected}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        days: selected ? prev.days.filter((value) => value !== day) : [...prev.days, day],
                      }))
                    }
                    className={cn(
                      "h-11 rounded-xl text-sm font-semibold",
                      selected ? "bg-coral text-on-coral" : "bg-surface-2 text-muted",
                    )}
                  >
                    {DAY_LETTER[day]}
                  </button>
                );
              })}
            </div>
          ) : null}
          {draft.mode === "times" ? (
            <div className="mt-1 flex items-center justify-between rounded-2xl bg-surface-2 px-2 py-1">
              <button
                type="button"
                aria-label="Fewer days"
                onClick={() => setDraft((prev) => ({ ...prev, perWeek: Math.max(1, prev.perWeek - 1) }))}
                className="grid size-11 place-items-center rounded-xl text-fg"
              >
                <Minus className="size-5" aria-hidden="true" />
              </button>
              <p className="text-center">
                <span className="block text-2xl font-semibold tabular-nums">{draft.perWeek}</span>
                <span className="text-xs text-muted">days a week</span>
              </p>
              <button
                type="button"
                aria-label="More days"
                onClick={() => setDraft((prev) => ({ ...prev, perWeek: Math.min(6, prev.perWeek + 1) }))}
                className="grid size-11 place-items-center rounded-xl text-fg"
              >
                <Plus className="size-5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </fieldset>
      </form>
    </Sheet>
  );
}

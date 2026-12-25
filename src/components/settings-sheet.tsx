import { useEffect, useState } from "react";
import { Sheet } from "@/components/sheet";
import {
  bestStreak,
  completionCount,
  currentStreak,
  formatPretty,
  streakUnit,
  type Habit,
} from "@/lib/habits";

export function SettingsSheet({
  open,
  habit,
  onOpenChange,
  onArchive,
  onDelete,
}: {
  open: boolean;
  habit: Habit;
  onOpenChange: (open: boolean) => void;
  onArchive: (archived: boolean) => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const streak = currentStreak(habit);
  const best = bestStreak(habit);
  const unit = streakUnit(habit, best);

  useEffect(() => {
    if (open) setConfirming(false);
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange} label={habit.name} description="History stays with this habit.">
      <div className="grid gap-3">
        <dl className="panel grid gap-3 p-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Current streak</dt>
            <dd className="font-medium tabular-nums">
              {streak} {streakUnit(habit, streak)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Best streak</dt>
            <dd className="font-medium tabular-nums">
              {best} {unit}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Check-ins</dt>
            <dd className="font-medium tabular-nums">{completionCount(habit)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Started</dt>
            <dd className="font-medium">{formatPretty(habit.createdAt)}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={() => onArchive(!habit.archived)}
          className="h-12 rounded-2xl border border-line text-sm font-medium"
        >
          {habit.archived ? "Unarchive" : "Archive"}
        </button>
        {habit.archived ? (
          <p className="text-sm text-muted">Archived habits stay out of today’s count.</p>
        ) : null}
        {confirming ? (
          <div className="grid gap-2 rounded-2xl border border-line p-4">
            <p className="text-sm text-pretty text-muted">
              Delete {habit.name}? Check-ins and notes for this habit will be removed from this device.
            </p>
            <button
              type="button"
              onClick={onDelete}
              className="h-12 rounded-full bg-coral text-sm font-semibold text-on-coral"
            >
              Delete habit
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="h-11 text-sm font-medium text-muted">
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="h-12 text-sm font-medium text-coral">
            Delete habit
          </button>
        )}
      </div>
    </Sheet>
  );
}

import { useState } from "react";
import { Check } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { isDue, todayKey, type Habit } from "@/lib/habits";
import { cn } from "@/lib/cn";
import { HabitGlyph } from "@/components/icons";
import { Heatmap } from "@/components/heatmap";

export function HabitCard({
  habit,
  onToggle,
  onToggleSpot,
}: {
  habit: Habit;
  onToggle: () => void;
  onToggleSpot: (spotId: string) => void;
}) {
  const today = todayKey();
  const done = Boolean(habit.logs[today]?.done);
  const due = isDue(habit, today);
  const [pop, setPop] = useState(false);
  const spots = habit.spots;
  const spotsDone = spots.filter((spot) => spot.logs[today]?.done).length;

  if (spots.length > 0) {
    return (
      <article id={`habit-${habit.id}`} className="panel p-4">
        <Link
          to="/habit/$habitId"
          params={{ habitId: habit.id }}
          className="flex min-w-0 items-center gap-3 rounded-2xl"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-icon text-coral">
            <HabitGlyph name={habit.icon} className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg font-semibold tracking-tight">{habit.name}</span>
            <span className="block text-sm text-muted tabular-nums">
              {spotsDone} of {spots.length} today
            </span>
          </span>
        </Link>
        <ul className="mt-3 grid gap-2">
          {spots.map((spot) => {
            const spotDone = Boolean(spot.logs[today]?.done);
            return (
              <li key={spot.id} className="flex items-center gap-3">
                <Link
                  to="/habit/$habitId"
                  params={{ habitId: habit.id }}
                  className="min-w-0 flex-1 truncate text-base font-medium"
                >
                  {spot.name}
                </Link>
                <button
                  type="button"
                  aria-pressed={spotDone}
                  aria-label={spotDone ? `Uncheck ${spot.name}` : `Check ${spot.name}`}
                  onClick={() => onToggleSpot(spot.id)}
                  className={cn(
                    "grid size-11 shrink-0 place-items-center rounded-2xl border active:scale-95",
                    spotDone ? "border-coral bg-coral text-on-coral" : "border-line bg-bg/40 text-fg",
                  )}
                >
                  <Check className="size-5" strokeWidth={2.5} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </article>
    );
  }

  return (
    <article id={`habit-${habit.id}`} className="panel relative p-4">
      <div className="flex items-center gap-3">
        <Link
          to="/habit/$habitId"
          params={{ habitId: habit.id }}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-icon text-coral">
            <HabitGlyph name={habit.icon} className="size-6" />
          </span>
          <span className="truncate text-lg font-semibold tracking-tight">{habit.name}</span>
          {habit.archived ? <span className="shrink-0 text-xs font-medium text-coral">Archived</span> : null}
        </Link>
        <button
          type="button"
          aria-pressed={done}
          aria-label={done ? `Uncheck ${habit.name} for today` : `Check ${habit.name} for today`}
          onClick={() => {
            setPop(true);
            onToggle();
          }}
          onAnimationEnd={() => setPop(false)}
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-2xl border transition active:scale-95",
            done ? "border-coral bg-coral text-on-coral" : "border-line bg-bg/40 text-fg",
            !done && !due && "opacity-45",
            pop && "check-pop",
          )}
        >
          <Check className="size-6" strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>
      <Link
        to="/habit/$habitId"
        params={{ habitId: habit.id }}
        aria-label={`${habit.name} details`}
        className="mt-4 block rounded-xl"
      >
        <Heatmap habit={habit} />
      </Link>
    </article>
  );
}

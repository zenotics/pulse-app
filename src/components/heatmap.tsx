import { useEffect, useRef } from "react";
import { monthLabelFor, todayKey, weeksEnding, type Habit } from "@/lib/habits";
import { cn } from "@/lib/cn";

const WEEKDAY_LABELS = ["", "Tue", "", "Thu", "", "Sat", ""];

export function Heatmap({
  habit,
  weeks = 26,
  labeled = false,
}: {
  habit: Habit;
  weeks?: number;
  labeled?: boolean;
}) {
  const today = todayKey();
  const columns = weeksEnding(today, weeks);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!labeled) return;
    const el = scroller.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, [labeled, habit.id, weeks]);

  const grid = (
    <div className={cn("flex gap-1", labeled ? "w-max" : "w-full")}>
      {columns.map((week, index) => {
        const label = labeled ? monthLabelFor(week, columns[index - 1]) : "";
        return (
          <div key={week[0]} className={cn("flex flex-col gap-1", !labeled && "min-w-0 flex-1")}>
            {labeled ? (
              <div className="h-4 text-xs leading-none whitespace-nowrap text-faint">{label}</div>
            ) : null}
            {week.map((key) => {
              const done = Boolean(habit.logs[key]?.done) && key <= today;
              return (
                <span
                  key={key}
                  className={cn(
                    "rounded-full",
                    labeled ? "size-3.5" : "aspect-square w-full",
                    done ? "bg-coral" : "bg-heat",
                  )}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );

  if (!labeled) {
    return (
      <div aria-hidden="true" className="w-full">
        {grid}
      </div>
    );
  }

  return (
    <div className="flex gap-2" aria-hidden="true">
      <div className="flex w-8 shrink-0 flex-col gap-1">
        <div className="h-4" />
        {WEEKDAY_LABELS.map((label, index) => (
          <div key={index} className="flex h-3.5 items-center text-xs leading-none text-faint">
            {label}
          </div>
        ))}
      </div>
      <div ref={scroller} className="heat-scroll min-w-0 flex-1 overflow-x-auto">
        {grid}
      </div>
    </div>
  );
}

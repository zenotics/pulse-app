import { useRef } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  calendarCells,
  formatMonth,
  formatPretty,
  isFuture,
  todayKey,
  type Habit,
} from "@/lib/habits";
import { cn } from "@/lib/cn";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthCalendar({
  habit,
  year,
  month,
  onMonthChange,
  onToggle,
  onNote,
}: {
  habit: Habit;
  year: number;
  month: number;
  onMonthChange: (year: number, month: number) => void;
  onToggle: (key: string) => void;
  onNote: (key: string) => void;
}) {
  const today = todayKey();
  const cells = calendarCells(year, month);
  const choices = monthChoices(year, month);

  const shift = (amount: number) => {
    const next = new Date(year, month + amount, 1);
    onMonthChange(next.getFullYear(), next.getMonth());
  };

  const jumpToday = () => {
    const now = new Date();
    onMonthChange(now.getFullYear(), now.getMonth());
  };

  return (
    <section className="panel p-4">
      <div className="grid grid-cols-7 pb-2">
        {WEEKDAYS.map((day) => (
          <div key={day} className="text-center text-xs font-medium text-muted">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((cell) => (
          <DayCell
            key={cell.key}
            dateKey={cell.key}
            inMonth={cell.inMonth}
            done={Boolean(habit.logs[cell.key]?.done)}
            noted={Boolean(habit.logs[cell.key]?.note)}
            today={cell.key === today}
            future={isFuture(cell.key, today)}
            onToggle={() => onToggle(cell.key)}
            onNote={() => onNote(cell.key)}
          />
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <select
            aria-label="Month"
            className="h-12 w-full appearance-none rounded-full border border-line bg-transparent pr-9 pl-4 text-center text-base font-medium text-fg"
            value={`${year}-${month}`}
            onChange={(event) => {
              const [nextYear, nextMonth] = event.target.value.split("-").map(Number);
              if (nextYear === undefined || nextMonth === undefined) return;
              onMonthChange(nextYear, nextMonth);
            }}
          >
            {choices.map((choice) => (
              <option key={`${choice.year}-${choice.month}`} value={`${choice.year}-${choice.month}`}>
                {formatMonth(choice.year, choice.month)}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
        </div>
        <button
          type="button"
          onClick={jumpToday}
          className="h-12 shrink-0 rounded-full border border-line px-3 text-base font-medium text-fg"
        >
          Today
        </button>
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => shift(-1)}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-2 text-fg"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => shift(1)}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-2 text-fg"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-4 text-center text-sm text-muted">Press and hold a day to add a note</p>
    </section>
  );
}

function monthChoices(year: number, month: number) {
  const choices: { year: number; month: number }[] = [];
  for (let offset = -18; offset <= 12; offset += 1) {
    const date = new Date(year, month + offset, 1);
    choices.push({ year: date.getFullYear(), month: date.getMonth() });
  }
  return choices;
}

function DayCell({
  dateKey,
  inMonth,
  done,
  noted,
  today,
  future,
  onToggle,
  onNote,
}: {
  dateKey: string;
  inMonth: boolean;
  done: boolean;
  noted: boolean;
  today: boolean;
  future: boolean;
  onToggle: () => void;
  onNote: () => void;
}) {
  const held = useRef(false);
  const timer = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const day = Number(dateKey.slice(-2));

  const clear = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };

  return (
    <button
      type="button"
      className="no-callout grid h-12 place-items-center"
      aria-pressed={future ? undefined : done}
      aria-label={`${formatPretty(dateKey)}, ${done ? "done" : "not done"}${noted ? ", has note" : ""}`}
      onPointerDown={(event) => {
        if (future || event.button !== 0) return;
        held.current = false;
        origin.current = { x: event.clientX, y: event.clientY };
        clear();
        timer.current = window.setTimeout(() => {
          held.current = true;
          navigator.vibrate?.(12);
        }, 420);
      }}
      onPointerMove={(event) => {
        const dx = event.clientX - origin.current.x;
        const dy = event.clientY - origin.current.y;
        if (dx * dx + dy * dy > 100) clear();
      }}
      onPointerUp={() => {
        clear();
      }}
      onPointerCancel={() => {
        clear();
        held.current = false;
      }}
      onPointerLeave={() => {
        if (!held.current) clear();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        if (!future) onNote();
      }}
      onClick={() => {
        if (held.current) {
          held.current = false;
          if (!future) onNote();
          return;
        }
        if (!future) onToggle();
      }}
    >
      <span
        className={cn(
          "relative grid size-10 place-items-center rounded-2xl text-base font-medium tabular-nums",
          today && "today-mark",
          done && "text-coral",
          !done && inMonth && !future && "text-fg",
          (!inMonth || future) && !done && "text-faint",
        )}
      >
        {day}
        {noted ? (
          <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-coral" />
        ) : null}
      </span>
    </button>
  );
}

import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Pencil } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { TabBar } from "@/components/tab-bar";
import { useHabits } from "@/lib/habit-store";
import { formatPretty, todayKey } from "@/lib/habits";
import {
  LIFE_SPANS,
  formatWeeks,
  lifePosition,
  weekStartKey,
  weeksLived,
  type LifeCalendar,
} from "@/lib/life";
import { cn } from "@/lib/cn";

export const Route = createFileRoute("/life")({ component: LifePage });

function LifePage() {
  const api = useHabits();
  const [editing, setEditing] = useState(false);
  const [yearOpen, setYearOpen] = useState<number | null>(null);

  if (!api.ready) return <LifeSkeleton />;

  const life = api.life;

  return (
    <Screen>
      <main className="min-h-dvh pb-tab">
        <h1 className="sr-only">Life calendar</h1>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-3">
          <span className="size-11" aria-hidden="true" />
          <p className="text-sm font-medium text-muted">Life</p>
          {life ? (
            <RoundButton label="Edit life calendar" onClick={() => setEditing(true)}>
              <Pencil className="size-5" aria-hidden="true" />
            </RoundButton>
          ) : (
            <span className="size-11" aria-hidden="true" />
          )}
        </header>
        {life ? (
          <Calendar
            life={life}
            onOpenYear={setYearOpen}
          />
        ) : (
          <Setup
            onSave={(birthday, span) => api.setLife(birthday, span)}
          />
        )}
      </main>
      <TabBar />
      {life ? (
        <>
          <SetupSheet
            open={editing}
            life={life}
            onOpenChange={setEditing}
            onSave={(birthday, span) => {
              api.setLife(birthday, span);
              setEditing(false);
            }}
          />
          <YearSheet
            life={life}
            year={yearOpen}
            onOpenChange={(open) => {
              if (!open) setYearOpen(null);
            }}
            onSaveMark={(year, week, title) => api.setLifeMark(year, week, title)}
          />
        </>
      ) : null}
    </Screen>
  );
}

function Setup({ onSave }: { onSave: (birthday: string, span: number) => void }) {
  const [birthday, setBirthday] = useState("");
  const [span, setSpan] = useState<number>(90);
  const today = todayKey();
  const ready = birthday >= "1900-01-01" && birthday <= today;

  return (
    <div className="grid gap-5 px-4 pb-6">
      <div className="panel px-5 py-5">
        <span className="grid size-11 place-items-center rounded-2xl bg-icon text-coral">
          <CalendarDays className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-4 text-xl font-semibold tracking-tight text-balance">Your life, in weeks.</p>
        <p className="mt-2 text-sm text-pretty text-muted">
          Each square is one week. Filled squares are behind you. This stays separate from habits, work, sleep, and goals.
        </p>
      </div>
      <LifeFields birthday={birthday} span={span} onBirthday={setBirthday} onSpan={setSpan} />
      <button
        type="button"
        disabled={!ready}
        onClick={() => onSave(birthday, span)}
        className="h-12 rounded-full bg-coral text-sm font-semibold text-on-coral disabled:opacity-40"
      >
        Show my calendar
      </button>
    </div>
  );
}

function LifeFields({
  birthday,
  span,
  onBirthday,
  onSpan,
}: {
  birthday: string;
  span: number;
  onBirthday: (value: string) => void;
  onSpan: (value: number) => void;
}) {
  return (
    <div className="grid gap-4">
      <label className="grid gap-2">
        <span className="text-sm font-medium text-muted">Birthday</span>
        <input
          type="date"
          value={birthday}
          max={todayKey()}
          min="1900-01-01"
          onChange={(event) => onBirthday(event.target.value)}
          className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
        />
      </label>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium text-muted">Years to draw</legend>
        <div className="grid grid-cols-3 gap-2">
          {LIFE_SPANS.map((choice) => (
            <button
              key={choice}
              type="button"
              aria-pressed={span === choice}
              onClick={() => onSpan(choice)}
              className={cn(
                "h-12 rounded-2xl border text-sm font-medium",
                span === choice ? "border-coral bg-pill text-coral" : "border-line text-muted",
              )}
            >
              {choice}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function SetupSheet({
  open,
  life,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  life: LifeCalendar;
  onOpenChange: (open: boolean) => void;
  onSave: (birthday: string, span: number) => void;
}) {
  const [birthday, setBirthday] = useState(life.birthday);
  const [span, setSpan] = useState(life.span);
  const today = todayKey();
  const ready = birthday >= "1900-01-01" && birthday <= today;

  useEffect(() => {
    if (!open) return;
    setBirthday(life.birthday);
    setSpan(life.span);
  }, [open, life.birthday, life.span]);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      label="Life calendar"
      description="Marks stay on the week of your life."
      footer={
        <button
          type="button"
          disabled={!ready}
          onClick={() => onSave(birthday, span)}
          className="mb-2 h-12 w-full rounded-full bg-coral text-sm font-semibold text-on-coral disabled:opacity-40"
        >
          Save
        </button>
      }
    >
      <LifeFields birthday={birthday} span={span} onBirthday={setBirthday} onSpan={setSpan} />
    </Sheet>
  );
}

function Calendar({ life, onOpenYear }: { life: LifeCalendar; onOpenYear: (year: number) => void }) {
  const lived = weeksLived(life.birthday);
  const position = lifePosition(lived);
  const total = life.span * 52;
  const left = Math.max(0, total - lived);
  const marked = useMemo(() => new Set(life.marks.map((mark) => `${mark.year}-${mark.week}`)), [life.marks]);
  const currentYear = Math.min(position.year, life.span - 1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      document.getElementById(`life-year-${currentYear}`)?.scrollIntoView({ block: "center" });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [life.birthday, life.span, currentYear]);

  const decades = [];
  for (let start = 0; start < life.span; start += 10) decades.push(start);

  return (
    <div className="grid gap-5 px-4 pb-8">
      <section className="panel px-5 py-5">
        <p className="text-sm text-muted">{formatPretty(life.birthday)}</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{ageLabel(lived)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Stat label="Lived" value={formatWeeks(Math.min(lived, total))} />
          <Stat label="Left" value={formatWeeks(left)} />
        </div>
      </section>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
        <Swatch className="bg-coral" label="Lived" />
        <Swatch className="bg-coral outline outline-1 outline-fg" label="This week" />
        <Swatch className="bg-heat" label="Ahead" />
        <Swatch className="bg-fg" label="Marked" />
      </div>
      <div className="grid gap-5">
        {decades.map((start) => (
          <section key={start} className="grid gap-2">
            <h2 className="text-sm font-medium text-muted">
              Ages {start}–{Math.min(life.span, start + 10) - 1}
            </h2>
            <div className="grid gap-1">
              {Array.from({ length: Math.min(10, life.span - start) }, (_, offset) => start + offset).map((year) => (
                <button
                  key={year}
                  id={`life-year-${year}`}
                  type="button"
                  onClick={() => onOpenYear(year)}
                  aria-label={`Age ${year}`}
                  className="flex items-center gap-2 rounded-lg py-0.5"
                >
                  <span className="w-7 shrink-0 text-right text-xs font-medium text-faint tabular-nums">{year}</span>
                  <span className="grid min-w-0 flex-1 grid-cols-[repeat(52,minmax(0,1fr))]">
                    {Array.from({ length: 52 }, (_, week) => {
                      const index = year * 52 + week;
                      const isCurrent = index === lived && lived < total;
                      const isMarked = marked.has(`${year}-${week}`);
                      return (
                        <span
                          key={week}
                          className={cn(
                            "h-2.5 min-w-0",
                            isMarked ? "bg-fg" : index < lived ? "bg-coral" : "bg-heat",
                            isCurrent && !isMarked && "outline outline-1 outline-fg",
                          )}
                        />
                      );
                    })}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <Moments life={life} onOpen={onOpenYear} />
    </div>
  );
}

function YearSheet({
  life,
  year,
  onOpenChange,
  onSaveMark,
}: {
  life: LifeCalendar;
  year: number | null;
  onOpenChange: (open: boolean) => void;
  onSaveMark: (year: number, week: number, title: string) => void;
}) {
  const [week, setWeek] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const lived = weeksLived(life.birthday);
  const open = year !== null;

  useEffect(() => {
    if (year === null) return;
    const position = lifePosition(weeksLived(life.birthday));
    const initial = position.year === year ? position.week : 0;
    setWeek(initial);
    setDraft(life.marks.find((mark) => mark.year === year && mark.week === initial)?.title ?? "");
  }, [year]);

  if (year === null || week === null) return null;

  const start = weekStartKey(life.birthday, year, week);
  const existing = life.marks.find((mark) => mark.year === year && mark.week === week);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      label={`Age ${year}`}
      description={formatPretty(start)}
      footer={
        <div className="mb-2 grid gap-2">
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={() => onSaveMark(year, week, draft)}
            className="h-12 rounded-full bg-coral text-sm font-semibold text-on-coral disabled:opacity-40"
          >
            Save this week
          </button>
          {existing ? (
            <button type="button" onClick={() => { onSaveMark(year, week, ""); setDraft(""); }} className="h-11 text-sm font-medium text-coral">
              Remove mark
            </button>
          ) : null}
        </div>
      }
    >
      <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1">
        {Array.from({ length: 52 }, (_, index) => {
          const cell = year * 52 + index;
          const isMarked = life.marks.some((mark) => mark.year === year && mark.week === index);
          const isCurrent = cell === lived;
          return (
            <button
              key={index}
              type="button"
              aria-label={`Week ${index + 1}`}
              aria-pressed={week === index}
              onClick={() => {
                setWeek(index);
                setDraft(life.marks.find((mark) => mark.year === year && mark.week === index)?.title ?? "");
              }}
              className={cn(
                "h-8 rounded-md",
                isMarked ? "bg-fg" : cell < lived ? "bg-coral" : "bg-heat",
                week === index && "outline outline-2 outline-coral",
                isCurrent && !isMarked && week !== index && "outline outline-1 outline-fg",
              )}
            />
          );
        })}
      </div>
      <label className="mt-4 grid gap-2">
        <span className="text-sm font-medium text-muted">What happened this week</span>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Moved, graduated, a quiet week"
          maxLength={80}
          className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
        />
      </label>
    </Sheet>
  );
}

function Moments({ life, onOpen }: { life: LifeCalendar; onOpen: (year: number) => void }) {
  const marks = [...life.marks].sort((a, b) => a.year - b.year || a.week - b.week);
  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-semibold tracking-tight">Marked weeks</h2>
      {marks.length === 0 ? (
        <p className="text-sm text-pretty text-muted">Tap a year, then a week, to remember what happened.</p>
      ) : (
        <ul className="grid gap-2">
          {marks.map((mark) => (
            <li key={mark.id}>
              <button type="button" onClick={() => onOpen(mark.year)} className="panel w-full px-4 py-3 text-left">
                <span className="block text-sm text-muted">
                  Age {mark.year} · {formatPretty(weekStartKey(life.birthday, mark.year, mark.week))}
                </span>
                <span className="mt-1 block font-semibold">{mark.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Swatch({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={cn("size-3 rounded-sm", className)} aria-hidden="true" />
      {label}
    </span>
  );
}

function ageLabel(lived: number): string {
  const { year, week } = lifePosition(lived);
  if (year === 0) return formatWeeks(week);
  const years = `${year} ${year === 1 ? "year" : "years"}`;
  if (week === 0) return years;
  return `${years}, ${week} ${week === 1 ? "week" : "weeks"}`;
}

function LifeSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh px-4 pt-safe">
        <div className="panel h-40" />
      </main>
    </Screen>
  );
}

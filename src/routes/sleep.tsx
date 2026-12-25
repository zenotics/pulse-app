import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Minus, Moon, Plus } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { SleepSheet } from "@/components/sleep-sheet";
import { TabBar } from "@/components/tab-bar";
import { useHabits } from "@/lib/habit-store";
import { addDays, formatPretty, todayKey } from "@/lib/habits";
import { formatClock, formatDuration, minutesBetween } from "@/lib/work-log";
import {
  SLEEP_GOAL_MAX,
  SLEEP_GOAL_MIN,
  averageNights,
  clockTime,
  formatTime,
  qualityLabel,
  shiftClock,
  sortSleep,
  type SleepEntry,
} from "@/lib/sleep";

export const Route = createFileRoute("/sleep")({ component: SleepPage });

function SleepPage() {
  const api = useHabits();
  const [manual, setManual] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  if (!api.ready) return <SleepSkeleton />;

  const today = todayKey();
  const nights = sortSleep(api.sleepLogs);
  const latestDate = nights[0]?.date;
  const sameDay = latestDate ? nights.filter((entry) => entry.date === latestDate) : [];
  const latest = sameDay.reduce<SleepEntry | undefined>(
    (best, entry) => (!best || entry.minutes > best.minutes ? entry : best),
    undefined,
  );
  const editing = api.sleepLogs.find((entry) => entry.id === editId);
  const average = averageNights(api.sleepLogs, today);
  const lastLabel =
    latest && (latest.date === today || latest.date === addDays(today, -1))
      ? "Last night"
      : latest
        ? formatPretty(latest.date, today)
        : "Last night";

  const wakeUp = () => {
    const started = api.stopBed();
    if (started === null) return;
    const now = Date.now();
    const minutes = minutesBetween(started);
    const bed = clockTime(started);
    const wakeClock = clockTime(now);
    const id = api.addSleep({
      date: today,
      bed,
      wake: wakeClock === bed ? shiftClock(bed, minutes) : wakeClock,
      minutes,
      quality: null,
      note: "",
    });
    setManual(false);
    setEditId(id);
  };

  return (
    <Screen>
      <main className="min-h-dvh pb-tab">
        <h1 className="sr-only">Sleep</h1>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-3">
          <span className="size-11" aria-hidden="true" />
          <p className="text-sm font-medium text-muted">Sleep</p>
          <RoundButton
            label="Log sleep"
            onClick={() => {
              setEditId(null);
              setManual(true);
            }}
          >
            <Plus className="size-5" aria-hidden="true" />
          </RoundButton>
        </header>

        <div className="px-4">
          {api.bedtimeAt !== null ? (
            <section className="panel p-5">
              <SleepClock startedAt={api.bedtimeAt} />
              <p className="mt-1 text-center text-sm text-muted">
                In bed since {formatTime(clockTime(api.bedtimeAt))}
              </p>
              <button
                type="button"
                onClick={wakeUp}
                className="mt-5 h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral"
              >
                I'm up
              </button>
              <button
                type="button"
                onClick={api.cancelBed}
                className="mt-2 h-11 w-full text-sm font-medium text-muted"
              >
                Still up
              </button>
            </section>
          ) : latest ? (
            <button
              type="button"
              onClick={() => {
                setManual(false);
                setEditId(latest.id);
              }}
              className="panel w-full p-5 text-left"
            >
              <p className="text-center text-sm font-medium text-muted">{lastLabel}</p>
              <p className="mt-1 text-center text-5xl font-semibold tracking-tight tabular-nums">
                {formatDuration(latest.minutes)}
              </p>
              <p className="mt-1 text-center text-sm text-muted">
                {formatTime(latest.bed)} – {formatTime(latest.wake)}
                {latest.quality ? ` · ${qualityLabel(latest.quality)}` : ""}
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-heat">
                <div
                  className="h-full rounded-full bg-coral"
                  style={{ width: `${Math.min(100, (latest.minutes / api.sleepGoal) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-center text-sm text-faint tabular-nums">
                {formatDuration(latest.minutes)} of {formatDuration(api.sleepGoal)}
              </p>
            </button>
          ) : (
            <section className="panel p-5 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-icon text-coral">
                <Moon className="size-7" aria-hidden="true" />
              </div>
              <p className="mt-5 text-2xl font-semibold tracking-tight text-balance">No nights logged</p>
              <p className="mt-2 text-sm text-pretty text-muted">Tap when you get into bed, or add last night.</p>
              <button
                type="button"
                onClick={api.startBed}
                className="mt-5 h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral"
              >
                Going to bed
              </button>
            </section>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
          <span className="inline-flex items-center rounded-full bg-pill px-3 py-1.5 text-sm font-medium text-coral tabular-nums">
            7-night avg · {average === null ? "—" : formatDuration(average)}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-pill py-1 pr-1 pl-3 text-sm font-medium text-coral tabular-nums">
            Goal {formatDuration(api.sleepGoal)}
            <button
              type="button"
              aria-label="Lower sleep goal"
              disabled={api.sleepGoal <= SLEEP_GOAL_MIN}
              onClick={() => api.setSleepGoal(api.sleepGoal - 30)}
              className="grid size-7 place-items-center rounded-full text-coral disabled:opacity-40"
            >
              <Minus className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Raise sleep goal"
              disabled={api.sleepGoal >= SLEEP_GOAL_MAX}
              onClick={() => api.setSleepGoal(api.sleepGoal + 30)}
              className="grid size-7 place-items-center rounded-full text-coral disabled:opacity-40"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </button>
          </span>
        </div>

        {api.bedtimeAt === null && nights.length > 0 ? (
          <div className="px-4 pt-3">
            <button
              type="button"
              onClick={api.startBed}
              className="h-12 w-full rounded-full border border-line text-sm font-semibold"
            >
              Going to bed
            </button>
          </div>
        ) : null}

        {nights.length > 0 ? (
          <section className="panel mx-4 mt-4 mb-6 px-4 py-2">
            <h2 className="pt-3 pb-1 text-sm font-medium text-muted">Nights</h2>
            <ul className="divide-y divide-line">
              {nights.map((entry) => (
                <li key={entry.id}>
                  <NightRow
                    entry={entry}
                    today={today}
                    onOpen={() => {
                      setManual(false);
                      setEditId(entry.id);
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
      <TabBar />
      <SleepSheet
        open={manual || editId !== null}
        entry={manual ? undefined : editing}
        onOpenChange={(open) => {
          if (!open) {
            setManual(false);
            setEditId(null);
          }
        }}
        onSave={(draft) => {
          if (editId && !manual) api.updateSleep(editId, draft);
          else api.addSleep(draft);
        }}
        onDelete={editId && !manual ? () => api.deleteSleep(editId) : undefined}
      />
    </Screen>
  );
}

function NightRow({ entry, today, onOpen }: { entry: SleepEntry; today: string; onOpen: () => void }) {
  const quality = qualityLabel(entry.quality);
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 py-3 text-left">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-icon text-coral">
        <Moon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {formatTime(entry.bed)} – {formatTime(entry.wake)}
        </span>
        <span className="block truncate text-sm text-muted">
          {formatPretty(entry.date, today)}
          {quality ? ` · ${quality}` : ""}
          {entry.note ? ` · ${entry.note}` : ""}
        </span>
      </span>
      <span className="shrink-0 text-sm font-medium text-coral tabular-nums">{formatDuration(entry.minutes)}</span>
    </button>
  );
}

function SleepClock({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  return (
    <p className="text-center text-5xl font-semibold tracking-tight tabular-nums">{formatClock(now - startedAt)}</p>
  );
}

function SleepSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh px-4 pt-safe">
        <div className="panel h-44" />
        <div className="panel mt-4 h-28" />
      </main>
    </Screen>
  );
}

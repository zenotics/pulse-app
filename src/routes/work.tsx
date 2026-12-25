import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, Plus } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { TabBar } from "@/components/tab-bar";
import { WorkSheet } from "@/components/work-sheet";
import { useHabits } from "@/lib/habit-store";
import { formatPretty, todayKey } from "@/lib/habits";
import {
  formatClock,
  formatDuration,
  groupWork,
  minutesBetween,
  todayMinutes,
  weekMinutes,
  type WorkEntry,
} from "@/lib/work-log";

export const Route = createFileRoute("/work")({ component: WorkPage });

function WorkPage() {
  const api = useHabits();
  const [manual, setManual] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  if (!api.ready) return <WorkSkeleton />;

  const editing = api.workLogs.find((entry) => entry.id === editId);
  const groups = groupWork(api.workLogs);
  const today = todayKey();
  const todayTotal = todayMinutes(api.workLogs, today);
  const weekTotal = weekMinutes(api.workLogs, today);

  const stop = () => {
    const started = api.stopTimer();
    if (started === null) return;
    const id = api.addWork({
      date: today,
      title: "Work session",
      minutes: minutesBetween(started),
      note: "",
    });
    setManual(false);
    setEditId(id);
  };

  return (
    <Screen>
      <main className="min-h-dvh pb-tab">
        <h1 className="sr-only">Work log</h1>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-3">
          <span className="size-11" aria-hidden="true" />
          <p className="text-sm font-medium text-muted">Work log</p>
          <RoundButton label="Log work" onClick={() => { setEditId(null); setManual(true); }}>
            <Plus className="size-5" aria-hidden="true" />
          </RoundButton>
        </header>

        <div className="px-4">
          <section className="panel p-5">
            <TimerReadout startedAt={api.timerStartedAt} />
            <p className="mt-1 text-center text-sm text-muted">
              {api.timerStartedAt ? "Timer running" : "Start when you sit down"}
            </p>
            {api.timerStartedAt ? (
              <button
                type="button"
                onClick={stop}
                className="mt-5 h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral"
              >
                Stop and save
              </button>
            ) : (
              <button
                type="button"
                onClick={api.startTimer}
                className="mt-5 h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral"
              >
                Start timer
              </button>
            )}
          </section>
        </div>

        <div className="flex flex-wrap gap-2 px-4 pt-4">
          <span className="inline-flex items-center rounded-full bg-pill px-3 py-1.5 text-sm font-medium text-coral tabular-nums">
            Today · {formatDuration(todayTotal)}
          </span>
          <span className="inline-flex items-center rounded-full bg-pill px-3 py-1.5 text-sm font-medium text-coral tabular-nums">
            This week · {formatDuration(weekTotal)}
          </span>
        </div>

        {groups.length === 0 ? (
          <div className="px-6 pt-14 text-center">
            <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-icon text-coral">
              <Clock className="size-7" aria-hidden="true" />
            </div>
            <p className="mt-5 text-2xl font-semibold tracking-tight text-balance">No work logged</p>
            <p className="mt-2 text-sm text-pretty text-muted">Start the timer, or add a block you already finished.</p>
          </div>
        ) : (
          <div className="grid gap-4 px-4 pt-4 pb-6">
            {groups.map((group) => (
              <section key={group.date} className="panel px-4 py-2">
                <div className="flex items-center justify-between pt-3 pb-1">
                  <h2 className="text-sm font-medium text-muted">{formatPretty(group.date, today)}</h2>
                  <p className="text-sm font-medium text-coral tabular-nums">{formatDuration(group.total)}</p>
                </div>
                <ul className="divide-y divide-line">
                  {group.entries.map((entry) => (
                    <li key={entry.id}>
                      <WorkRow entry={entry} onOpen={() => { setManual(false); setEditId(entry.id); }} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
      <TabBar />
      <WorkSheet
        open={manual || editId !== null}
        entry={manual ? undefined : editing}
        onOpenChange={(open) => {
          if (!open) {
            setManual(false);
            setEditId(null);
          }
        }}
        onSave={(draft) => {
          if (editId && !manual) api.updateWork(editId, draft);
          else api.addWork(draft);
        }}
        onDelete={editId && !manual ? () => api.deleteWork(editId) : undefined}
      />
    </Screen>
  );
}

function WorkRow({ entry, onOpen }: { entry: WorkEntry; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 py-3 text-left">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-icon text-coral">
        <Clock className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{entry.title}</span>
        {entry.note ? <span className="block truncate text-sm text-muted">{entry.note}</span> : null}
      </span>
      <span className="shrink-0 text-sm font-medium text-coral tabular-nums">{formatDuration(entry.minutes)}</span>
    </button>
  );
}

function TimerReadout({ startedAt }: { startedAt: number | null }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  const label = startedAt === null ? "00:00:00" : formatClock(now - startedAt);
  return <p className="text-center text-5xl font-semibold tracking-tight tabular-nums">{label}</p>;
}

function WorkSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh px-4 pt-safe">
        <div className="panel h-44" />
        <div className="panel mt-4 h-28" />
      </main>
    </Screen>
  );
}

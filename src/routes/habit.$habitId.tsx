import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronLeft, Flame, Pencil, Plus, Repeat, Settings } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { Heatmap } from "@/components/heatmap";
import { MonthCalendar } from "@/components/calendar";
import { HabitSheet } from "@/components/habit-sheet";
import { NoteSheet } from "@/components/note-sheet";
import { SettingsSheet } from "@/components/settings-sheet";
import { HabitGlyph } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useHabits } from "@/lib/habit-store";
import {
  currentStreak,
  formatPretty,
  notesFor,
  scheduleLabel,
  streakUnit,
  todayKey,
  tracksSpots,
  type Habit,
} from "@/lib/habits";

export const Route = createFileRoute("/habit/$habitId")({
  component: HabitPage,
});

function HabitPage() {
  const { habitId } = Route.useParams();
  const api = useHabits();
  const navigate = useNavigate();
  const habit = api.habits.find((item) => item.id === habitId);
  const [editing, setEditing] = useState(false);
  const [settings, setSettings] = useState(false);
  const [note, setNote] = useState<{ spotId: string | null; key: string } | null>(null);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  useEffect(() => {
    setEditing(false);
    setSettings(false);
    setNote(null);
    window.scrollTo(0, 0);
  }, [habitId]);

  if (!api.ready) return <DetailSkeleton />;

  if (!habit) {
    return (
      <Screen>
        <main className="grid min-h-dvh place-items-center px-6 text-center">
          <div>
            <p className="text-xl font-semibold">That habit is gone</p>
            <Link to="/" className="mt-4 inline-block text-sm font-medium text-coral">
              Back to habits
            </Link>
          </div>
        </main>
      </Screen>
    );
  }

  const streak = currentStreak(habit);
  const notes = notesFor(habit);
  const today = todayKey();
  const showSpots = tracksSpots(habit);
  const noteSpot = note?.spotId ? habit.spots.find((spot) => spot.id === note.spotId) : undefined;

  return (
    <Screen>
      <main className="min-h-dvh pb-safe">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-2">
          <RoundButton label="Back" onClick={() => navigate({ to: "/" })}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </RoundButton>
          <div className="flex gap-2">
            <RoundButton label="Edit habit" onClick={() => setEditing(true)}>
              <Pencil className="size-5" aria-hidden="true" />
            </RoundButton>
            <RoundButton label="Habit settings" onClick={() => setSettings(true)}>
              <Settings className="size-5" aria-hidden="true" />
            </RoundButton>
          </div>
        </header>

        <div className="flex items-center gap-3 px-4 pt-2 pb-5">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-icon text-coral">
            <HabitGlyph name={habit.icon} className="size-7" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-balance">{habit.name}</h1>
            <p className="truncate text-sm text-muted">{habit.description || "No description"}</p>
          </div>
        </div>

        {showSpots ? (
          <SpotList
            habit={habit}
            year={cursor.year}
            month={cursor.month}
            onMonthChange={(year, month) => setCursor({ year, month })}
            onAdd={(name) => api.addSpot(habit.id, name)}
            onRename={(spotId, name) => api.renameSpot(habit.id, spotId, name)}
            onDelete={(spotId) => api.deleteSpot(habit.id, spotId)}
            onToggle={(spotId, key) => api.toggleSpot(habit.id, spotId, key)}
            onNote={(spotId, key) => setNote({ spotId, key })}
          />
        ) : (
          <>
        <div className="px-4">
          <div className="panel overflow-hidden p-4">
            <Heatmap habit={habit} weeks={52} labeled />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 px-4 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pill px-3 py-1.5 text-sm font-medium text-coral">
            <Flame className="size-4" aria-hidden="true" />
            <span className="tabular-nums">
              {streak} {streakUnit(habit, streak)}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pill px-3 py-1.5 text-sm font-medium text-coral">
            <Repeat className="size-4" aria-hidden="true" />
            {scheduleLabel(habit)}
          </span>
        </div>

        <div className="px-4 pt-4">
          <MonthCalendar
            habit={habit}
            year={cursor.year}
            month={cursor.month}
            onMonthChange={(year, month) => setCursor({ year, month })}
            onToggle={(key) => api.toggleDay(habit.id, key)}
            onNote={(key) => setNote({ spotId: null, key })}
          />
        </div>

        <section className="panel mx-4 mt-4 p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-icon text-coral">
              <Pencil className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              {notes.length === 0 ? (
                <>
                  <p className="font-semibold">No notes yet</p>
                  <p className="text-sm text-pretty text-muted">What went well? What got in the way?</p>
                </>
              ) : (
                <>
                  <p className="font-semibold tabular-nums">{notes.length === 1 ? "1 note" : `${notes.length} notes`}</p>
                  <p className="text-sm text-muted">Hold a day, or open one below.</p>
                </>
              )}
            </div>
            <button
              type="button"
              aria-label="Add a note for today"
              onClick={() => setNote({ spotId: null, key: today })}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-coral text-on-coral active:scale-95"
            >
              <Plus className="size-5" aria-hidden="true" />
            </button>
          </div>
          {notes.length > 0 ? (
            <ul className="mt-3 divide-y divide-line">
              {notes.map((item) => (
                <li key={item.key}>
                  <button type="button" onClick={() => setNote({ spotId: null, key: item.key })} className="w-full py-3 text-left">
                    <p className="text-xs font-medium text-coral">{formatPretty(item.key)}</p>
                    <p className="mt-1 text-sm text-pretty text-fg">{item.note}</p>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
          </>
        )}
      </main>

      <HabitSheet
        open={editing}
        habit={habit}
        onOpenChange={setEditing}
        onSave={(draft) => api.updateHabit(habit.id, draft)}
      />
      <SettingsSheet
        open={settings}
        habit={habit}
        onOpenChange={setSettings}
        onArchive={(archived) => api.setArchived(habit.id, archived)}
        onDelete={() => {
          api.deleteHabit(habit.id);
          navigate({ to: "/" });
        }}
      />
      <NoteSheet
        habit={noteSpot ? { ...habit, logs: noteSpot.logs } : habit}
        dateKey={note?.key ?? null}
        onOpenChange={(open) => {
          if (!open) setNote(null);
        }}
        onSave={(key, done, text) => {
          if (note?.spotId) api.setSpotDay(habit.id, note.spotId, key, done, text);
          else api.setDay(habit.id, key, done, text);
        }}
      />
    </Screen>
  );
}

function SpotList({
  habit,
  year,
  month,
  onMonthChange,
  onAdd,
  onRename,
  onDelete,
  onToggle,
  onNote,
}: {
  habit: Habit;
  year: number;
  month: number;
  onMonthChange: (year: number, month: number) => void;
  onAdd: (name: string) => void;
  onRename: (spotId: string, name: string) => void;
  onDelete: (spotId: string) => void;
  onToggle: (spotId: string, key: string) => void;
  onNote: (spotId: string, key: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [rename, setRename] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const today = todayKey();

  return (
    <div className="grid gap-5 px-4 pb-8">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const name = draft.trim();
          if (!name) return;
          onAdd(name);
          setDraft("");
        }}
      >
        <label className="sr-only" htmlFor="spot-name">
          Location
        </label>
        <input
          id="spot-name"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Kitchen, curb, recycling"
          maxLength={40}
          className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
        />
        <button type="submit" className="h-12 shrink-0 rounded-full bg-coral px-4 text-sm font-semibold text-on-coral">
          Add
        </button>
      </form>
      {habit.spots.length === 0 ? (
        <p className="text-sm text-pretty text-muted">
          Add each place you take garbage. Every one gets its own calendar, and you check them separately from the home screen.
        </p>
      ) : (
        habit.spots.map((spot) => {
          const done = Boolean(spot.logs[today]?.done);
          return (
            <section key={spot.id} className="grid gap-3">
              {renaming === spot.id ? (
                <form
                  className="flex items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    onRename(spot.id, rename);
                    setRenaming(null);
                  }}
                >
                  <input
                    value={rename}
                    onChange={(event) => setRename(event.target.value)}
                    maxLength={40}
                    aria-label="Location name"
                    className="h-11 min-w-0 flex-1 rounded-2xl border border-line bg-surface-2 px-3 text-base text-fg outline-none"
                  />
                  <button type="submit" className="text-sm font-semibold text-coral">
                    Save
                  </button>
                  <button type="button" onClick={() => setRenaming(null)} className="text-sm font-medium text-muted">
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">{spot.name}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setRenaming(spot.id);
                      setRename(spot.name);
                      setRemoving(null);
                    }}
                    className="text-sm font-medium text-muted"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    aria-pressed={done}
                    aria-label={done ? `Uncheck ${spot.name} for today` : `Check ${spot.name} for today`}
                    onClick={() => onToggle(spot.id, today)}
                    className={cn(
                      "grid size-11 shrink-0 place-items-center rounded-2xl border",
                      done ? "border-coral bg-coral text-on-coral" : "border-line text-fg",
                    )}
                  >
                    <Check className="size-5" strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </div>
              )}
              {removing === spot.id ? (
                <div className="flex items-center gap-3">
                  <p className="text-sm text-muted">Remove this calendar?</p>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(spot.id);
                      setRemoving(null);
                    }}
                    className="text-sm font-semibold text-coral"
                  >
                    Remove
                  </button>
                  <button type="button" onClick={() => setRemoving(null)} className="text-sm font-medium text-muted">
                    Keep
                  </button>
                </div>
              ) : renaming === spot.id ? null : (
                <button type="button" onClick={() => setRemoving(spot.id)} className="w-fit text-sm font-medium text-coral">
                  Remove
                </button>
              )}
              <MonthCalendar
                habit={{ ...habit, logs: spot.logs }}
                year={year}
                month={month}
                onMonthChange={onMonthChange}
                onToggle={(key) => onToggle(spot.id, key)}
                onNote={(key) => onNote(spot.id, key)}
              />
            </section>
          );
        })
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh px-4 pt-safe">
        <div className="flex justify-between">
          <span className="size-11 rounded-full bg-surface-2" />
          <span className="size-11 rounded-full bg-surface-2" />
        </div>
        <div className="panel mt-6 h-28" />
        <div className="panel mt-4 h-80" />
      </main>
    </Screen>
  );
}

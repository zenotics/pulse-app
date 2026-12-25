import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Plus, Trash2 } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { useHabits } from "@/lib/habit-store";
import { todayKey } from "@/lib/habits";
import {
  HORIZONS,
  horizonLabel,
  horizonWindow,
  rangeLabel,
  stepProgress,
  timingLabel,
  type Goal,
  type Horizon,
} from "@/lib/goals";
import { cn } from "@/lib/cn";

export const Route = createFileRoute("/goals/$goalId")({ component: GoalPage });

function GoalPage() {
  const { goalId } = Route.useParams();
  const api = useHabits();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const goal = api.goals.find((item) => item.id === goalId);

  if (!api.ready) return <GoalSkeleton />;

  if (!goal) {
    return (
      <Screen>
        <main className="grid min-h-dvh place-items-center px-6 text-center">
          <div>
            <p className="text-xl font-semibold">That goal is gone</p>
            <Link to="/goals" className="mt-4 inline-block text-sm font-medium text-coral">
              Back to goals
            </Link>
          </div>
        </main>
      </Screen>
    );
  }

  const progress = stepProgress(goal);
  const today = todayKey();

  const patch = (next: Partial<Omit<Goal, "id" | "at">>) => api.updateGoal(goal.id, next);

  const setHorizon = (horizon: Horizon) => {
    const window = horizonWindow(horizon, today);
    patch({ horizon, start: window.start, end: window.end });
  };

  const addStep = () => {
    patch({ steps: [...goal.steps, { id: crypto.randomUUID(), text: "", done: false }] });
  };

  return (
    <Screen>
      <main className="min-h-dvh pb-safe">
        <h1 className="sr-only">Edit goal</h1>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-3">
          <RoundButton label="Back" onClick={() => void navigate({ to: "/goals" })}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </RoundButton>
          <p className="text-sm font-medium text-muted">{timingLabel(goal, today)}</p>
          <span className="size-11" aria-hidden="true" />
        </header>

        <div className="grid gap-5 px-4 pb-8">
          <label className="grid gap-2">
            <span className="text-sm font-medium text-muted">Name</span>
            <input
              value={goal.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="Ship the portfolio"
              maxLength={80}
              className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
            />
          </label>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium text-muted">Period</legend>
            <div className="grid grid-cols-4 gap-2">
              {HORIZONS.map((horizon) => (
                <button
                  key={horizon}
                  type="button"
                  aria-pressed={goal.horizon === horizon}
                  onClick={() => setHorizon(horizon)}
                  className={cn(
                    "h-12 rounded-2xl border text-sm font-medium",
                    goal.horizon === horizon ? "border-coral bg-pill text-coral" : "border-line text-muted",
                  )}
                >
                  {horizonLabel(horizon)}
                </button>
              ))}
            </div>
            <p className="text-sm text-faint">Choosing a period sets the dates. Change either date if this goal is different.</p>
          </fieldset>

          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-2">
              <span className="text-sm font-medium text-muted">Starts</span>
              <input
                type="date"
                value={goal.start}
                onChange={(event) => {
                  const start = event.target.value;
                  if (!start) return;
                  patch({ start, end: goal.end < start ? start : goal.end });
                }}
                className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-medium text-muted">Ends</span>
              <input
                type="date"
                value={goal.end}
                onChange={(event) => {
                  const end = event.target.value;
                  if (!end) return;
                  patch({ end, start: end < goal.start ? end : goal.start });
                }}
                className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none"
              />
            </label>
          </div>
          <p className="text-sm text-muted">{rangeLabel(goal.start, goal.end)}</p>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-muted">What done looks like</span>
            <textarea
              value={goal.outcome}
              onChange={(event) => patch({ outcome: event.target.value })}
              placeholder="The proposal is sent, not just started."
              maxLength={400}
              rows={3}
              className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-fg outline-none"
            />
          </label>

          <section className="grid gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-muted">Details</h2>
              {progress.total > 0 ? (
                <p className="text-sm font-medium text-coral tabular-nums">
                  {progress.done} of {progress.total}
                </p>
              ) : null}
            </div>
            <ul className="grid gap-2">
              {goal.steps.map((step, index) => (
                <li key={step.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={step.done}
                    aria-label={step.done ? "Mark detail not done" : "Mark detail done"}
                    onClick={() => {
                      const steps = goal.steps.map((item) => (item.id === step.id ? { ...item, done: !item.done } : item));
                      patch({ steps });
                    }}
                    className={cn(
                      "grid size-11 shrink-0 place-items-center rounded-2xl border text-sm font-semibold",
                      step.done ? "border-coral bg-coral text-on-coral" : "border-line text-faint",
                    )}
                  >
                    {index + 1}
                  </button>
                  <input
                    value={step.text}
                    onChange={(event) => {
                      const text = event.target.value;
                      patch({ steps: goal.steps.map((item) => (item.id === step.id ? { ...item, text } : item)) });
                    }}
                    placeholder="A specific piece of this goal"
                    maxLength={120}
                    className={cn(
                      "h-12 min-w-0 flex-1 rounded-2xl border border-line bg-surface-2 px-4 text-base text-fg outline-none",
                      step.done && "text-muted line-through",
                    )}
                  />
                  <button
                    type="button"
                    aria-label="Remove detail"
                    onClick={() => patch({ steps: goal.steps.filter((item) => item.id !== step.id) })}
                    className="grid size-11 shrink-0 place-items-center rounded-2xl text-faint"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={addStep}
              disabled={goal.steps.length >= 30}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-line text-sm font-medium disabled:opacity-40"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add a detail
            </button>
          </section>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-muted">Notes</span>
            <textarea
              value={goal.notes}
              onChange={(event) => patch({ notes: event.target.value })}
              placeholder="Constraints, people, or why it matters."
              maxLength={500}
              rows={4}
              className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-fg outline-none"
            />
          </label>

          {confirming ? (
            <div className="grid gap-2 rounded-2xl border border-line p-4">
              <p className="text-sm text-pretty text-muted">Delete this goal and its details?</p>
              <button
                type="button"
                onClick={() => {
                  api.deleteGoal(goal.id);
                  void navigate({ to: "/goals" });
                }}
                className="h-12 rounded-full bg-coral text-sm font-semibold text-on-coral"
              >
                Delete goal
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="h-11 text-sm font-medium text-muted">
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="h-12 text-sm font-medium text-coral">
              Delete goal
            </button>
          )}
        </div>
      </main>
    </Screen>
  );
}

function GoalSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh px-4 pt-safe">
        <div className="panel h-40" />
      </main>
    </Screen>
  );
}

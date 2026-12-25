import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Target } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { TabBar } from "@/components/tab-bar";
import { useHabits } from "@/lib/habit-store";
import { todayKey } from "@/lib/habits";
import { horizonLabel, rangeLabel, stepProgress, timingLabel, type Goal, type Horizon } from "@/lib/goals";

export const Route = createFileRoute("/goals/")({ component: GoalsPage });

const SECTIONS: { horizon: Horizon; title: string; hint: string }[] = [
  { horizon: "day", title: "1 day", hint: "One thing to finish before tonight." },
  { horizon: "week", title: "1 week", hint: "Something you can finish before next Monday." },
  { horizon: "month", title: "1 month", hint: "A result you want by the end of this month." },
  { horizon: "year", title: "1 year", hint: "The bigger thing this year is for." },
];

function GoalsPage() {
  const api = useHabits();
  const navigate = useNavigate();

  if (!api.ready) return <GoalsSkeleton />;

  const today = todayKey();
  const openGoal = (horizon: Horizon) => {
    const id = api.addGoal(horizon);
    void navigate({ to: "/goals/$goalId", params: { goalId: id } });
  };

  return (
    <Screen>
      <main className="min-h-dvh pb-tab">
        <h1 className="sr-only">Goals</h1>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-3">
          <span className="size-11" aria-hidden="true" />
          <p className="text-sm font-medium text-muted">Goals</p>
          <RoundButton label="Add a day goal" onClick={() => openGoal("day")}>
            <Plus className="size-5" aria-hidden="true" />
          </RoundButton>
        </header>
        <div className="grid gap-8 px-4 pb-6">
          {SECTIONS.map((section) => {
            const goals = api.goals
              .filter((goal) => goal.horizon === section.horizon)
              .sort((a, b) => (a.end === b.end ? b.at - a.at : a.end < b.end ? -1 : 1));
            return (
              <section key={section.horizon} className="grid gap-3">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight">{section.title}</h2>
                    <p className="mt-0.5 text-sm text-muted">{section.hint}</p>
                  </div>
                </div>
                {goals.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => openGoal(section.horizon)}
                    className="panel flex items-center gap-3 px-4 py-4 text-left"
                  >
                    <span className="grid size-11 place-items-center rounded-2xl bg-icon text-coral">
                      <Target className="size-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-semibold">Add a {horizonLabel(section.horizon)} goal</span>
                      <span className="mt-0.5 block text-sm text-muted">Name it, then fill in the details.</span>
                    </span>
                  </button>
                ) : (
                  <div className="grid gap-3">
                    {goals.map((goal) => (
                      <GoalCard key={goal.id} goal={goal} today={today} onOpen={() => void navigate({ to: "/goals/$goalId", params: { goalId: goal.id } })} />
                    ))}
                    <button
                      type="button"
                      onClick={() => openGoal(section.horizon)}
                      className="h-12 rounded-2xl border border-line text-sm font-medium"
                    >
                      Add another
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </main>
      <TabBar />
    </Screen>
  );
}

function GoalCard({ goal, today, onOpen }: { goal: Goal; today: string; onOpen: () => void }) {
  const progress = stepProgress(goal);
  const ratio = progress.total === 0 ? 0 : progress.done / progress.total;
  const title = goal.title.trim() || "Untitled goal";
  return (
    <button type="button" onClick={onOpen} className="panel w-full px-4 py-4 text-left">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate font-semibold">{title}</span>
          <span className="mt-0.5 block text-sm text-muted">{rangeLabel(goal.start, goal.end)}</span>
        </span>
        <span className="shrink-0 text-sm font-medium text-coral">{timingLabel(goal, today)}</span>
      </div>
      {goal.outcome.trim() ? <p className="mt-2 line-clamp-2 text-sm text-pretty text-muted">{goal.outcome}</p> : null}
      {progress.total > 0 ? (
        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-heat">
            <div className="h-full rounded-full bg-coral" style={{ width: `${ratio * 100}%` }} />
          </div>
          <p className="mt-2 text-sm text-faint tabular-nums">
            {progress.done} of {progress.total} details
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-faint">No details yet</p>
      )}
    </button>
  );
}

function GoalsSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh px-4 pt-safe">
        <div className="panel h-28" />
        <div className="panel mt-4 h-28" />
      </main>
    </Screen>
  );
}

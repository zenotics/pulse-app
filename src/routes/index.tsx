import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, Menu, Plus } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { TabBar } from "@/components/tab-bar";
import { HabitCard } from "@/components/habit-card";
import { HabitSheet } from "@/components/habit-sheet";
import { MenuSheet } from "@/components/menu-sheet";
import { useHabits } from "@/lib/habit-store";
import { progressLabel, todayKey, todayProgress } from "@/lib/habits";
import { cn } from "@/lib/cn";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const api = useHabits();
  const [menu, setMenu] = useState(false);
  const [create, setCreate] = useState(false);

  if (!api.ready) return <HomeSkeleton />;

  const today = todayKey();
  const visible = api.habits
    .filter((habit) => api.showArchived || !habit.archived)
    .slice()
    .sort((a, b) => a.order - b.order);
  const progress = todayProgress(api.habits, today);
  const allDone = progress.due > 0 && progress.done >= progress.due;

  return (
    <Screen>
      <main className="min-h-dvh pb-tab">
        <h1 className="sr-only">Habits</h1>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-3">
          <RoundButton label="Menu" onClick={() => setMenu(true)}>
            <Menu className="size-5" aria-hidden="true" />
          </RoundButton>
          <p className={cn("text-sm font-medium tabular-nums", allDone ? "text-coral" : "text-muted")}>
            {progressLabel(progress)}
          </p>
          <RoundButton label="Add habit" onClick={() => setCreate(true)}>
            <Plus className="size-5" aria-hidden="true" />
          </RoundButton>
        </header>
        {visible.length === 0 ? (
          <div className="px-6 pt-16 text-center">
            <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-icon text-coral">
              <Activity className="size-7" aria-hidden="true" />
            </div>
            <p className="mt-5 text-2xl font-semibold tracking-tight text-balance">Start a streak</p>
            <p className="mt-2 text-sm text-pretty text-muted">Add something you want to show up for.</p>
            <button
              type="button"
              onClick={() => setCreate(true)}
              className="mt-6 h-12 rounded-full bg-coral px-6 text-base font-semibold text-on-coral"
            >
              Add a habit
            </button>
            {api.habits.length > 0 && !api.showArchived ? (
              <button
                type="button"
                onClick={() => api.setShowArchived(true)}
                className="mt-4 block w-full text-sm font-medium text-muted"
              >
                Show archived
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 px-4 pb-6">
            {visible.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onToggle={() => api.toggleDay(habit.id, today)}
                onToggleSpot={(spotId) => api.toggleSpot(habit.id, spotId, today)}
              />
            ))}
          </div>
        )}
      </main>
      <TabBar />
      <MenuSheet
        open={menu}
        onOpenChange={setMenu}
        habits={api.habits}
        workLogs={api.workLogs}
        sleepLogs={api.sleepLogs}
        sleepGoal={api.sleepGoal}
        goals={api.goals}
        life={api.life}
        schoolTasks={api.schoolTasks}
        showArchived={api.showArchived}
        onShowArchived={api.setShowArchived}
        onReplace={api.replaceHabits}
      />
      <HabitSheet
        open={create}
        onOpenChange={setCreate}
        onSave={(draft) => {
          const id = api.addHabit(draft);
          requestAnimationFrame(() => {
            document.getElementById(`habit-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
          });
        }}
      />
    </Screen>
  );
}

function HomeSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh">
        <header className="flex items-center justify-between px-4 pt-safe pb-3">
          <span className="size-11 rounded-full bg-surface-2" />
          <span className="h-4 w-24 rounded-full bg-surface-2" />
          <span className="size-11 rounded-full bg-surface-2" />
        </header>
        <div className="grid gap-4 px-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="panel h-40" />
          ))}
        </div>
      </main>
    </Screen>
  );
}

import { useRef, useState } from "react";
import { Sheet } from "@/components/sheet";
import { coerceBackup, progressLabel, todayProgress, type Habit } from "@/lib/habits";
import { readWorkLogs, type WorkEntry } from "@/lib/work-log";
import { readSleepGoal, readSleepLogs, type SleepEntry } from "@/lib/sleep";
import { readGoals, type Goal } from "@/lib/goals";
import { readLife, type LifeCalendar } from "@/lib/life";
import { readSchoolTasks, type SchoolTask } from "@/lib/school";
import { cn } from "@/lib/cn";

export function MenuSheet({
  open,
  onOpenChange,
  habits,
  workLogs,
  sleepLogs,
  sleepGoal,
  goals,
  life,
  schoolTasks,
  showArchived,
  onShowArchived,
  onReplace,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habits: Habit[];
  workLogs: WorkEntry[];
  sleepLogs: SleepEntry[];
  sleepGoal: number;
  goals: Goal[];
  life: LifeCalendar | null;
  schoolTasks: SchoolTask[];
  showArchived: boolean;
  onShowArchived: (show: boolean) => void;
  onReplace: (
    habits: Habit[],
    workLogs?: WorkEntry[] | null,
    sleepLogs?: SleepEntry[] | null,
    sleepGoal?: number | null,
    goals?: Goal[] | null,
    life?: LifeCalendar | null,
    schoolTasks?: SchoolTask[] | null,
  ) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const progress = todayProgress(habits);
  const ratio = progress.due === 0 ? 0 : Math.min(1, progress.done / progress.due);

  const exportBackup = () => {
    const payload = { version: 1, habits, workLogs, sleepLogs, sleepGoal, goals, life, schoolTasks };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pulse-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setError("");
        onOpenChange(next);
      }}
      label="Pulse"
      description="Saved with Pulse, so it is still here after the preview goes offline."
    >
      <div className="grid gap-4">
        <div className="panel p-4">
          <p className={cn("text-sm font-medium", progress.done >= progress.due && progress.due > 0 ? "text-coral" : "text-muted")}>
            {progressLabel(progress)}
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-heat">
            <div className="h-full rounded-full bg-coral" style={{ width: `${ratio * 100}%` }} />
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={showArchived}
          onClick={() => onShowArchived(!showArchived)}
          className="flex h-14 items-center justify-between rounded-2xl border border-line px-4"
        >
          <span className="text-sm font-medium">Show archived</span>
          <span className={cn("flex h-7 w-12 rounded-full p-0.5", showArchived ? "bg-coral" : "bg-line")}>
            <span
              className={cn(
                "block size-6 rounded-full bg-fg transition-transform",
                showArchived && "translate-x-5",
              )}
            />
          </span>
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={exportBackup}
            className="h-12 rounded-2xl border border-line text-sm font-medium"
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-12 rounded-2xl border border-line text-sm font-medium"
          >
            Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                const parsed = JSON.parse(await file.text()) as unknown;
                const next = coerceBackup(parsed);
                if (!next) {
                  setError("That file isn’t a Pulse backup.");
                  return;
                }
                onReplace(next, readWorkLogs(parsed), readSleepLogs(parsed), readSleepGoal(parsed), readGoals(parsed), readLife(parsed), readSchoolTasks(parsed));
                setError("");
                onOpenChange(false);
              } catch {
                setError("That file isn’t a Pulse backup.");
              }
            }}
          />
        </div>
        {error ? <p className="text-sm text-coral">{error}</p> : null}
        <p className="text-sm text-pretty text-faint">
          The starter habits are examples. Rename them, delete them, or add your own.
        </p>
      </div>
    </Sheet>
  );
}

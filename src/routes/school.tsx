import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, GraduationCap, Plus } from "lucide-react";
import { Screen, RoundButton } from "@/components/screen";
import { SchoolSheet } from "@/components/school-sheet";
import { TabBar } from "@/components/tab-bar";
import { useHabits } from "@/lib/habit-store";
import { todayKey } from "@/lib/habits";
import { dueLabel, schoolGroups, type SchoolTask } from "@/lib/school";
import { cn } from "@/lib/cn";

export const Route = createFileRoute("/school")({ component: SchoolPage });

function SchoolPage() {
  const api = useHabits();
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  if (!api.ready) return <SchoolSkeleton />;

  const editing = api.schoolTasks.find((task) => task.id === editId);
  const groups = schoolGroups(api.schoolTasks);
  const openCount = groups.overdue.length + groups.today.length + groups.upcoming.length;
  const sections = [
    { key: "overdue", title: "Late", tasks: groups.overdue },
    { key: "today", title: "Due today", tasks: groups.today },
    { key: "upcoming", title: "Coming up", tasks: groups.upcoming },
    { key: "done", title: "Done", tasks: groups.done },
  ].filter((section) => section.tasks.length > 0);

  return (
    <Screen>
      <main className="min-h-dvh pb-tab">
        <h1 className="sr-only">School tasks</h1>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-bg px-4 pt-safe pb-3">
          <span className="size-11" aria-hidden="true" />
          <p className="text-sm font-medium text-muted">School</p>
          <RoundButton label="Add a school task" onClick={() => { setEditId(null); setCreating(true); }}>
            <Plus className="size-5" aria-hidden="true" />
          </RoundButton>
        </header>
        <div className="grid gap-6 px-4 pb-6">
          {openCount === 0 && groups.done.length === 0 ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="panel flex items-center gap-3 px-4 py-4 text-left"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-icon text-coral">
                <GraduationCap className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold">Add a school task</span>
                <span className="mt-0.5 block text-sm text-muted">Class, assignment, and when it is due.</span>
              </span>
            </button>
          ) : (
            sections.map((section) => (
              <section key={section.key} className="grid gap-3">
                <h2 className="text-lg font-semibold tracking-tight">{section.title}</h2>
                <ul className="grid gap-3">
                  {section.tasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      today={todayKey()}
                      onToggle={() => api.toggleSchool(task.id)}
                      onOpen={() => { setCreating(false); setEditId(task.id); }}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </main>
      <TabBar />
      <SchoolSheet
        open={creating}
        onOpenChange={setCreating}
        onSave={(draft) => api.addSchool(draft)}
      />
      <SchoolSheet
        open={Boolean(editing)}
        task={editing}
        onOpenChange={(open) => { if (!open) setEditId(null); }}
        onSave={(draft) => { if (editing) api.updateSchool(editing.id, draft); }}
        onDelete={() => {
          if (!editing) return;
          api.deleteSchool(editing.id);
          setEditId(null);
        }}
      />
    </Screen>
  );
}

function TaskRow({
  task,
  today,
  onToggle,
  onOpen,
}: {
  task: SchoolTask;
  today: string;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const late = !task.done && task.due < today;
  return (
    <li className="panel flex items-center gap-3 px-4 py-4">
      <button
        type="button"
        aria-pressed={task.done}
        aria-label={task.done ? `Mark ${task.title} not done` : `Mark ${task.title} done`}
        onClick={onToggle}
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-2xl border",
          task.done ? "border-coral bg-coral text-on-coral" : "border-line text-faint",
        )}
      >
        <Check className="size-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className={cn("block truncate font-semibold", task.done && "text-muted line-through")}>{task.title}</span>
        <span className={cn("mt-0.5 block truncate text-sm", late ? "text-coral" : "text-muted")}>
          {task.subject ? `${task.subject} · ` : ""}
          {dueLabel(task.due, today)}
        </span>
      </button>
    </li>
  );
}

function SchoolSkeleton() {
  return (
    <Screen>
      <main className="min-h-dvh px-4 pt-safe">
        <div className="panel h-28" />
      </main>
    </Screen>
  );
}

import { addDays, todayKey } from "@/lib/habits";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export type SchoolTask = {
  id: string;
  title: string;
  subject: string;
  due: string;
  note: string;
  done: boolean;
  at: number;
};

export type SchoolDraft = {
  title: string;
  subject: string;
  due: string;
  note: string;
};

export function coerceSchoolTask(input: unknown): SchoolTask | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<SchoolTask>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  if (typeof raw.title !== "string" || !raw.title.trim()) return null;
  if (typeof raw.due !== "string" || !DATE_KEY.test(raw.due)) return null;
  return {
    id: raw.id,
    title: raw.title.trim().slice(0, 80),
    subject: typeof raw.subject === "string" ? raw.subject.trim().slice(0, 40) : "",
    due: raw.due,
    note: typeof raw.note === "string" ? raw.note.slice(0, 500) : "",
    done: Boolean(raw.done),
    at: typeof raw.at === "number" && Number.isFinite(raw.at) ? raw.at : Date.now(),
  };
}

export function coerceSchoolList(input: unknown): SchoolTask[] {
  if (!Array.isArray(input)) return [];
  return input.map(coerceSchoolTask).filter((task): task is SchoolTask => task !== null);
}

export function readSchoolTasks(input: unknown): SchoolTask[] | null {
  if (!input || typeof input !== "object" || !("schoolTasks" in input)) return null;
  const raw = (input as { schoolTasks: unknown }).schoolTasks;
  if (!Array.isArray(raw)) return null;
  return coerceSchoolList(raw);
}

export function dueLabel(due: string, today = todayKey()): string {
  if (due === today) return "Due today";
  if (due === addDays(today, 1)) return "Due tomorrow";
  const date = due;
  const [year, month, day] = date.split("-").map(Number);
  const formatted = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  return due < today ? `Late · ${formatted}` : formatted;
}

function byDue(a: SchoolTask, b: SchoolTask): number {
  if (a.due === b.due) return b.at - a.at;
  return a.due < b.due ? -1 : 1;
}

export function schoolGroups(tasks: SchoolTask[], today = todayKey()) {
  const open = tasks.filter((task) => !task.done);
  return {
    overdue: open.filter((task) => task.due < today).sort(byDue),
    today: open.filter((task) => task.due === today).sort(byDue),
    upcoming: open.filter((task) => task.due > today).sort(byDue),
    done: tasks.filter((task) => task.done).sort((a, b) => b.at - a.at),
  };
}

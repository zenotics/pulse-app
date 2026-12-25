import { addDays, startOfWeek, todayKey } from "@/lib/habits";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export type WorkEntry = {
  id: string;
  date: string;
  title: string;
  minutes: number;
  note: string;
  at: number;
};

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return [hours, mins, secs].map((part) => String(part).padStart(2, "0")).join(":");
}

export function minutesBetween(startedAt: number, now = Date.now()): number {
  const ms = Math.max(0, now - startedAt);
  return Math.min(24 * 60, Math.max(1, Math.round(ms / 60000)));
}

export function sumMinutes(entries: WorkEntry[], from: string, to: string): number {
  return entries.reduce((total, entry) => {
    if (entry.date < from || entry.date > to) return total;
    return total + entry.minutes;
  }, 0);
}

export function todayMinutes(entries: WorkEntry[], today = todayKey()): number {
  return sumMinutes(entries, today, today);
}

export function weekMinutes(entries: WorkEntry[], today = todayKey()): number {
  const start = startOfWeek(today);
  return sumMinutes(entries, start, addDays(start, 6));
}

export function groupWork(entries: WorkEntry[]): { date: string; total: number; entries: WorkEntry[] }[] {
  const sorted = [...entries].sort((a, b) => (a.date === b.date ? b.at - a.at : a.date < b.date ? 1 : -1));
  const groups: { date: string; total: number; entries: WorkEntry[] }[] = [];
  for (const entry of sorted) {
    const last = groups[groups.length - 1];
    if (!last || last.date !== entry.date) {
      groups.push({ date: entry.date, total: entry.minutes, entries: [entry] });
    } else {
      last.entries.push(entry);
      last.total += entry.minutes;
    }
  }
  return groups;
}

export function coerceWorkEntry(input: unknown): WorkEntry | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<WorkEntry>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  if (typeof raw.title !== "string" || !raw.title.trim()) return null;
  if (typeof raw.date !== "string" || !DATE_KEY.test(raw.date)) return null;
  if (typeof raw.minutes !== "number" || !Number.isFinite(raw.minutes)) return null;
  const minutes = Math.min(24 * 60, Math.max(1, Math.round(raw.minutes)));
  return {
    id: raw.id,
    date: raw.date,
    title: raw.title.trim().slice(0, 80),
    minutes,
    note: typeof raw.note === "string" ? raw.note.trim().slice(0, 500) : "",
    at: typeof raw.at === "number" && Number.isFinite(raw.at) ? raw.at : Date.now(),
  };
}

export function readWorkLogs(input: unknown): WorkEntry[] | null {
  if (!input || typeof input !== "object" || !("workLogs" in input)) return null;
  const raw = (input as { workLogs: unknown }).workLogs;
  if (!Array.isArray(raw)) return null;
  return raw.map(coerceWorkEntry).filter((entry): entry is WorkEntry => entry !== null);
}

export function coerceWorkList(input: unknown): WorkEntry[] {
  if (!Array.isArray(input)) return [];
  return input.map(coerceWorkEntry).filter((entry): entry is WorkEntry => entry !== null);
}

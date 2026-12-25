import { addDays, parseKey, todayKey } from "@/lib/habits";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const LIFE_SPANS = [80, 90, 100] as const;

export type LifeMark = {
  id: string;
  year: number;
  week: number;
  title: string;
};

export type LifeCalendar = {
  birthday: string;
  span: number;
  marks: LifeMark[];
};

export function weeksLived(birthday: string, today = todayKey()): number {
  const diff = parseKey(today).getTime() - parseKey(birthday).getTime();
  if (diff < 0) return 0;
  return Math.floor(diff / WEEK_MS);
}

export function lifePosition(lived: number): { year: number; week: number } {
  return { year: Math.floor(lived / 52), week: lived % 52 };
}

export function weekStartKey(birthday: string, year: number, week: number): string {
  return addDays(birthday, (year * 52 + week) * 7);
}

export function formatWeeks(count: number): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? "week" : "weeks"}`;
}

function clampSpan(value: unknown): number | null {
  const span = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(span) || span < 60 || span > 120) return null;
  return span;
}

function coerceMark(input: unknown, span: number): LifeMark | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<LifeMark>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  if (typeof raw.year !== "number" || !Number.isInteger(raw.year) || raw.year < 0 || raw.year >= span) return null;
  if (typeof raw.week !== "number" || !Number.isInteger(raw.week) || raw.week < 0 || raw.week > 51) return null;
  if (typeof raw.title !== "string") return null;
  const title = raw.title.trim().slice(0, 80);
  if (!title) return null;
  return { id: raw.id, year: raw.year, week: raw.week, title };
}

export function coerceLife(input: unknown, today = todayKey()): LifeCalendar | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<LifeCalendar>;
  if (typeof raw.birthday !== "string" || !DATE_KEY.test(raw.birthday)) return null;
  if (raw.birthday > today || raw.birthday < "1900-01-01") return null;
  const span = clampSpan(raw.span);
  if (span === null) return null;
  const marks = Array.isArray(raw.marks)
    ? raw.marks.map((mark) => coerceMark(mark, span)).filter((mark): mark is LifeMark => mark !== null).slice(0, 300)
    : [];
  return { birthday: raw.birthday, span, marks };
}

export function readLife(input: unknown): LifeCalendar | null | undefined {
  if (!input || typeof input !== "object" || !("life" in input)) return undefined;
  const raw = (input as { life: unknown }).life;
  if (raw == null) return null;
  return coerceLife(raw);
}

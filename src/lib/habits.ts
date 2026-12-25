export type Schedule =
  | { kind: "daily" }
  | { kind: "weekdays" }
  | { kind: "weekends" }
  | { kind: "custom"; days: number[] }
  | { kind: "times"; perWeek: number };

export type DayLog = {
  done: boolean;
  note?: string;
};

export type HabitSpot = {
  id: string;
  name: string;
  logs: Record<string, DayLog>;
};

export type Habit = {
  id: string;
  name: string;
  description: string;
  icon: string;
  createdAt: string;
  archived: boolean;
  schedule: Schedule;
  logs: Record<string, DayLog>;
  spots: HabitSpot[];
  order: number;
};

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(key: string, amount: number): string {
  const date = parseKey(key);
  date.setDate(date.getDate() + amount);
  return todayKey(date);
}

export function startOfWeek(key: string): string {
  const date = parseKey(key);
  const mondayIndex = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - mondayIndex);
  return todayKey(date);
}

export function isFuture(key: string, today = todayKey()): boolean {
  return key > today;
}

export function isScheduledOn(habit: Habit, key: string): boolean {
  const day = parseKey(key).getDay();
  switch (habit.schedule.kind) {
    case "daily":
    case "times":
      return true;
    case "weekdays":
      return day >= 1 && day <= 5;
    case "weekends":
      return day === 0 || day === 6;
    case "custom":
      return habit.schedule.days.includes(day);
    default:
      return true;
  }
}

export function countWeek(habit: Habit, weekStart: string): number {
  let count = 0;
  for (let i = 0; i < 7; i += 1) {
    if (habit.logs[addDays(weekStart, i)]?.done) count += 1;
  }
  return count;
}

export function isDue(habit: Habit, today = todayKey()): boolean {
  if (habit.archived) return false;
  if (habit.schedule.kind === "times") {
    return countWeek(habit, startOfWeek(today)) < habit.schedule.perWeek;
  }
  return isScheduledOn(habit, today);
}

export function currentStreak(habit: Habit, today = todayKey()): number {
  if (habit.schedule.kind === "times") {
    const per = habit.schedule.perWeek;
    let week = startOfWeek(today);
    if (countWeek(habit, week) < per) week = addDays(week, -7);
    let streak = 0;
    for (let i = 0; i < 600; i += 1) {
      if (countWeek(habit, week) < per) break;
      streak += 1;
      week = addDays(week, -7);
    }
    return streak;
  }

  let cursor = today;
  if (isScheduledOn(habit, cursor) && !habit.logs[cursor]?.done) {
    cursor = addDays(cursor, -1);
  }
  let streak = 0;
  for (let i = 0; i < 5000; i += 1) {
    if (isScheduledOn(habit, cursor)) {
      if (!isLogged(habit, cursor)) break;
      streak += 1;
    }
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function earliestKey(habit: Habit, today = todayKey()): string {
  let min = habit.createdAt && DATE_KEY.test(habit.createdAt) ? habit.createdAt : today;
  for (const key of Object.keys(habit.logs)) {
    if (key < min) min = key;
  }
  const floor = addDays(today, -365 * 6);
  return min < floor ? floor : min;
}

export function bestStreak(habit: Habit, today = todayKey()): number {
  if (habit.schedule.kind === "times") {
    const per = habit.schedule.perWeek;
    let week = startOfWeek(earliestKey(habit, today));
    const end = startOfWeek(today);
    let best = 0;
    let run = 0;
    for (let i = 0; i < 600 && week <= end; i += 1) {
      const met = countWeek(habit, week) >= per;
      const current = week === end;
      if (met) {
        run += 1;
        if (run > best) best = run;
      } else if (!current) {
        run = 0;
      }
      week = addDays(week, 7);
    }
    return best;
  }

  const start = earliestKey(habit, today);
  if (start > today) return 0;
  let cursor = start;
  let best = 0;
  let run = 0;
  for (let i = 0; i < 5000 && cursor <= today; i += 1) {
    if (isScheduledOn(habit, cursor)) {
      if (habit.logs[cursor]?.done) {
        run += 1;
        if (run > best) best = run;
      } else if (cursor !== today) {
        run = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }
  return best;
}

export function completionCount(habit: Habit): number {
  let count = 0;
  for (const log of Object.values(habit.logs)) {
    if (log.done) count += 1;
  }
  return count;
}

export function streakUnit(habit: Habit, count: number): string {
  if (habit.schedule.kind === "times") return count === 1 ? "week" : "weeks";
  return count === 1 ? "day" : "days";
}

export function scheduleLabel(habit: Habit): string {
  switch (habit.schedule.kind) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Weekdays";
    case "weekends":
      return "Weekends";
    case "times":
      return habit.schedule.perWeek === 1 ? "1× a week" : `${habit.schedule.perWeek}× a week`;
    case "custom": {
      const days = [...habit.schedule.days].sort(
        (a, b) => ((a + 6) % 7) - ((b + 6) % 7),
      );
      if (days.length === 0) return "No days";
      return days.map((day) => DAY_NAMES[day] ?? "").join(" ");
    }
    default:
      return "Every day";
  }
}

export function todayProgress(habits: Habit[], today = todayKey()): { done: number; due: number } {
  let due = 0;
  let done = 0;
  for (const habit of habits) {
    if (!isDue(habit, today)) continue;
    due += 1;
    if (isLogged(habit, today)) done += 1;
  }
  return { done, due };
}

export function isLogged(habit: Habit, key: string): boolean {
  if (habit.spots.length === 0) return Boolean(habit.logs[key]?.done);
  return habit.spots.every((spot) => Boolean(spot.logs[key]?.done));
}

export function tracksSpots(habit: Habit): boolean {
  return habit.spots.length > 0 || habit.name.trim().toLowerCase() === "garbage";
}

export function progressLabel(progress: { done: number; due: number }): string {
  if (progress.due === 0) return "Nothing due today";
  if (progress.done >= progress.due) return "All done today";
  return `${progress.done} of ${progress.due} today`;
}

export function weeksEnding(today: string, count: number): string[][] {
  const end = startOfWeek(today);
  const start = addDays(end, -(count - 1) * 7);
  const columns: string[][] = [];
  for (let w = 0; w < count; w += 1) {
    const weekStart = addDays(start, w * 7);
    columns.push(Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)));
  }
  return columns;
}

export function monthLabelFor(week: string[], previous?: string[]): string {
  const monday = parseKey(week[0] ?? todayKey());
  if (!previous) return monday.toLocaleDateString("en-US", { month: "short" });
  const prev = parseKey(previous[0] ?? todayKey());
  if (monday.getMonth() !== prev.getMonth() || monday.getFullYear() !== prev.getFullYear()) {
    return monday.toLocaleDateString("en-US", { month: "short" });
  }
  return "";
}

export function calendarCells(year: number, month: number): { key: string; inMonth: boolean }[] {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - startOffset);
  const cells: { key: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({ key: todayKey(date), inMonth: date.getMonth() === month });
  }
  return cells;
}

export function formatMonth(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export function formatPretty(key: string, today = todayKey()): string {
  const date = parseKey(key);
  const sameYear = date.getFullYear() === parseKey(today).getFullYear();
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });
}

export function notesFor(habit: Habit): { key: string; note: string }[] {
  return Object.entries(habit.logs)
    .flatMap(([key, log]) => {
      const note = log.note?.trim();
      return note ? [{ key, note }] : [];
    })
    .sort((a, b) => (a.key < b.key ? 1 : -1));
}

export function writeLog(
  logs: Record<string, DayLog>,
  key: string,
  done: boolean,
  note?: string,
): Record<string, DayLog> {
  const next = { ...logs };
  const clean = note?.trim().slice(0, 500) ?? "";
  if (!done && !clean) {
    delete next[key];
    return next;
  }
  next[key] = clean ? { done, note: clean } : { done };
  return next;
}

export function normalizeSchedule(schedule: Schedule): Schedule {
  if (schedule.kind === "custom") {
    const days = [...new Set(schedule.days.filter((day) => day >= 0 && day <= 6))].sort(
      (a, b) => a - b,
    );
    if (days.length === 0 || days.length === 7) return { kind: "daily" };
    const key = days.join(",");
    if (key === "1,2,3,4,5") return { kind: "weekdays" };
    if (key === "0,6") return { kind: "weekends" };
    return { kind: "custom", days };
  }
  if (schedule.kind === "times") {
    const perWeek = Math.min(6, Math.max(1, Math.round(schedule.perWeek || 1)));
    return { kind: "times", perWeek };
  }
  if (schedule.kind === "weekdays" || schedule.kind === "weekends" || schedule.kind === "daily") {
    return { kind: schedule.kind };
  }
  return { kind: "daily" };
}

export function starterHabits(today = todayKey()): Habit[] {
  const createdAt = addDays(today, -180);
  const names = [
    ["seed-meditation", "Meditation"],
    ["seed-workout", "Workout"],
    ["seed-book", "Book"],
    ["seed-cleaning", "Cleaning"],
  ] as const;
  return names.map(([id, name], order) => ({
    id,
    name,
    description: "",
    icon: "activity",
    createdAt,
    archived: false,
    schedule: { kind: "daily" },
    logs: {},
    spots: [],
    order,
  }));
}

function sanitizeSpots(input: unknown): HabitSpot[] {
  if (!Array.isArray(input)) return [];
  const spots: HabitSpot[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Partial<HabitSpot>;
    if (typeof raw.id !== "string" || !raw.id.trim()) continue;
    if (typeof raw.name !== "string" || !raw.name.trim()) continue;
    spots.push({
      id: raw.id,
      name: raw.name.trim().slice(0, 40),
      logs: sanitizeLogs(raw.logs),
    });
    if (spots.length >= 12) break;
  }
  return spots;
}

function sanitizeLogs(logs: unknown): Record<string, DayLog> {
  if (!logs || typeof logs !== "object") return {};
  const out: Record<string, DayLog> = {};
  for (const [key, value] of Object.entries(logs as Record<string, unknown>)) {
    if (!DATE_KEY.test(key) || !value || typeof value !== "object") continue;
    const record = value as { done?: unknown; note?: unknown };
    const done = Boolean(record.done);
    const note = typeof record.note === "string" ? record.note.trim().slice(0, 500) : "";
    if (!done && !note) continue;
    out[key] = note ? { done, note } : { done };
  }
  return out;
}

export function coerceHabit(input: unknown, fallbackOrder = 0): Habit | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<Habit>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  if (typeof raw.name !== "string" || !raw.name.trim()) return null;
  if (!raw.schedule || typeof raw.schedule !== "object" || !("kind" in raw.schedule)) return null;
  const kind = raw.schedule.kind;
  if (kind !== "daily" && kind !== "weekdays" && kind !== "weekends" && kind !== "custom" && kind !== "times") {
    return null;
  }
  return {
    id: raw.id,
    name: raw.name.trim().slice(0, 40),
    description: typeof raw.description === "string" ? raw.description.trim().slice(0, 180) : "",
    icon: typeof raw.icon === "string" && raw.icon ? raw.icon : "activity",
    createdAt: typeof raw.createdAt === "string" && DATE_KEY.test(raw.createdAt) ? raw.createdAt : todayKey(),
    archived: Boolean(raw.archived),
    schedule: normalizeSchedule(raw.schedule),
    logs: sanitizeLogs(raw.logs),
    spots: sanitizeSpots(raw.spots),
    order: typeof raw.order === "number" && Number.isFinite(raw.order) ? raw.order : fallbackOrder,
  };
}

export function coerceBackup(input: unknown): Habit[] | null {
  const raw = Array.isArray(input)
    ? input
    : input && typeof input === "object" && Array.isArray((input as { habits?: unknown }).habits)
      ? (input as { habits: unknown[] }).habits
      : null;
  if (!raw) return null;
  const habits = raw
    .map((item, index) => coerceHabit(item, index))
    .filter((habit): habit is Habit => habit !== null);
  if (raw.length > 0 && habits.length === 0) return null;
  return habits;
}

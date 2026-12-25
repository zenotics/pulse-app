import { addDays, todayKey } from "@/lib/habits";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export const SLEEP_GOAL_MIN = 4 * 60;
export const SLEEP_GOAL_MAX = 12 * 60;
export const SLEEP_GOAL_DEFAULT = 8 * 60;

export const QUALITY = [
  { value: 1, label: "Poor" },
  { value: 2, label: "Fair" },
  { value: 3, label: "Okay" },
  { value: 4, label: "Good" },
  { value: 5, label: "Great" },
] as const;

export type SleepQuality = (typeof QUALITY)[number]["value"];

export type SleepEntry = {
  id: string;
  date: string;
  bed: string;
  wake: string;
  minutes: number;
  quality: SleepQuality | null;
  note: string;
  at: number;
};

export type SleepDraft = {
  date: string;
  bed: string;
  wake: string;
  minutes: number;
  quality: SleepQuality | null;
  note: string;
};

export function clockTime(ms: number): string {
  const date = new Date(ms);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function formatTime(clock: string): string {
  const match = CLOCK.exec(clock);
  if (!match) return clock;
  const hours = Number(clock.slice(0, 2));
  const mins = clock.slice(3);
  const hour = hours % 12 || 12;
  return `${hour}:${mins} ${hours < 12 ? "am" : "pm"}`;
}

export function shiftClock(clock: string, minutes: number): string {
  const start = Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
  const total = (start + Math.max(0, Math.round(minutes))) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function sleepMinutes(bed: string, wake: string): number {
  if (!CLOCK.test(bed) || !CLOCK.test(wake)) return 0;
  const start = Number(bed.slice(0, 2)) * 60 + Number(bed.slice(3));
  const end = Number(wake.slice(0, 2)) * 60 + Number(wake.slice(3));
  if (start === end) return 0;
  return end > start ? end - start : end + 24 * 60 - start;
}

export function qualityLabel(quality: SleepQuality | null): string {
  return QUALITY.find((item) => item.value === quality)?.label ?? "";
}

export function clampSleepGoal(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const minutes = Math.round(value / 30) * 30;
  if (minutes < SLEEP_GOAL_MIN || minutes > SLEEP_GOAL_MAX) return null;
  return minutes;
}

export function sortSleep(entries: SleepEntry[]): SleepEntry[] {
  return [...entries].sort((a, b) => (a.date === b.date ? b.at - a.at : a.date < b.date ? 1 : -1));
}

export function averageNights(entries: SleepEntry[], today = todayKey(), days = 7): number | null {
  const start = addDays(today, -(days - 1));
  const totals = new Map<string, number>();
  for (const entry of entries) {
    if (entry.date < start || entry.date > today) continue;
    totals.set(entry.date, (totals.get(entry.date) ?? 0) + entry.minutes);
  }
  if (totals.size === 0) return null;
  let sum = 0;
  for (const minutes of totals.values()) sum += minutes;
  return Math.round(sum / totals.size);
}

function asQuality(value: unknown): SleepQuality | null {
  if (value === 1 || value === 2 || value === 3 || value === 4 || value === 5) return value;
  return null;
}

export function coerceSleepEntry(input: unknown): SleepEntry | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<SleepEntry>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  if (typeof raw.date !== "string" || !DATE_KEY.test(raw.date)) return null;
  if (typeof raw.bed !== "string" || !CLOCK.test(raw.bed)) return null;
  if (typeof raw.wake !== "string" || !CLOCK.test(raw.wake)) return null;
  const computed = sleepMinutes(raw.bed, raw.wake);
  const minutes =
    typeof raw.minutes === "number" && Number.isFinite(raw.minutes)
      ? Math.min(24 * 60, Math.max(1, Math.round(raw.minutes)))
      : computed;
  if (minutes < 1) return null;
  return {
    id: raw.id,
    date: raw.date,
    bed: raw.bed,
    wake: raw.wake,
    minutes,
    quality: asQuality(raw.quality),
    note: typeof raw.note === "string" ? raw.note.trim().slice(0, 500) : "",
    at: typeof raw.at === "number" && Number.isFinite(raw.at) ? raw.at : Date.now(),
  };
}

export function coerceSleepList(input: unknown): SleepEntry[] {
  if (!Array.isArray(input)) return [];
  return input.map(coerceSleepEntry).filter((entry): entry is SleepEntry => entry !== null);
}

export function readSleepLogs(input: unknown): SleepEntry[] | null {
  if (!input || typeof input !== "object" || !("sleepLogs" in input)) return null;
  const raw = (input as { sleepLogs: unknown }).sleepLogs;
  if (!Array.isArray(raw)) return null;
  return raw.map(coerceSleepEntry).filter((entry): entry is SleepEntry => entry !== null);
}

export function readSleepGoal(input: unknown): number | null {
  if (!input || typeof input !== "object" || !("sleepGoal" in input)) return null;
  return clampSleepGoal((input as { sleepGoal: unknown }).sleepGoal);
}

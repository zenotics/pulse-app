import { coerceBackup, starterHabits, type Habit } from "@/lib/habits";
import { coerceGoalList, type Goal } from "@/lib/goals";
import { SLEEP_GOAL_DEFAULT, clampSleepGoal, coerceSleepList, type SleepEntry } from "@/lib/sleep";
import { coerceWorkList, type WorkEntry } from "@/lib/work-log";
import { coerceLife, type LifeCalendar } from "@/lib/life";
import { coerceSchoolList, type SchoolTask } from "@/lib/school";

export const PULSE_STORAGE_KEY = "pulse.habits.v1";

export type PulseData = {
  habits: Habit[];
  showArchived: boolean;
  workLogs: WorkEntry[];
  timerStartedAt: number | null;
  sleepLogs: SleepEntry[];
  sleepGoal: number;
  bedtimeAt: number | null;
  goals: Goal[];
  life: LifeCalendar | null;
  schoolTasks: SchoolTask[];
  updatedAt: number;
};

export function emptyPulse(): PulseData {
  return {
    habits: starterHabits(),
    showArchived: false,
    workLogs: [],
    timerStartedAt: null,
    sleepLogs: [],
    sleepGoal: SLEEP_GOAL_DEFAULT,
    bedtimeAt: null,
    goals: [],
    life: null,
    schoolTasks: [],
    updatedAt: 0,
  };
}

export function normalizePulse(input: unknown): PulseData | null {
  if (!input || typeof input !== "object") return null;
  const parsed = input as {
    habits?: unknown;
    showArchived?: unknown;
    workLogs?: unknown;
    timerStartedAt?: unknown;
    sleepLogs?: unknown;
    sleepGoal?: unknown;
    bedtimeAt?: unknown;
    goals?: unknown;
    life?: unknown;
    schoolTasks?: unknown;
    updatedAt?: unknown;
  };
  const habits = coerceBackup(parsed);
  if (!habits) return null;
  return {
    habits,
    showArchived: Boolean(parsed.showArchived),
    workLogs: coerceWorkList(parsed.workLogs),
    timerStartedAt: typeof parsed.timerStartedAt === "number" ? parsed.timerStartedAt : null,
    sleepLogs: coerceSleepList(parsed.sleepLogs),
    sleepGoal: clampSleepGoal(parsed.sleepGoal) ?? SLEEP_GOAL_DEFAULT,
    bedtimeAt: typeof parsed.bedtimeAt === "number" ? parsed.bedtimeAt : null,
    goals: coerceGoalList(parsed.goals),
    life: coerceLife(parsed.life),
    schoolTasks: coerceSchoolList(parsed.schoolTasks),
    updatedAt: typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt) ? parsed.updatedAt : 0,
  };
}

export function pickPulse(local: PulseData | null, remote: PulseData | null): PulseData {
  if (local && remote) return remote.updatedAt > local.updatedAt ? remote : local;
  return local ?? remote ?? emptyPulse();
}

export function readLocalPulse(): PulseData | null {
  try {
    const raw = localStorage.getItem(PULSE_STORAGE_KEY);
    if (!raw) return null;
    return normalizePulse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeLocalPulse(data: PulseData) {
  localStorage.setItem(PULSE_STORAGE_KEY, JSON.stringify(data));
}


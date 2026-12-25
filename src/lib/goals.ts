import { addDays, parseKey, startOfWeek, todayKey } from "@/lib/habits";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export const HORIZONS = ["day", "week", "month", "year"] as const;

export type Horizon = (typeof HORIZONS)[number];

export type GoalStep = {
  id: string;
  text: string;
  done: boolean;
};

export type Goal = {
  id: string;
  title: string;
  horizon: Horizon;
  start: string;
  end: string;
  outcome: string;
  notes: string;
  steps: GoalStep[];
  at: number;
};

export function horizonLabel(horizon: Horizon): string {
  if (horizon === "day") return "1 day";
  if (horizon === "week") return "1 week";
  if (horizon === "month") return "1 month";
  return "1 year";
}

export function horizonWindow(horizon: Horizon, today = todayKey()): { start: string; end: string } {
  if (horizon === "day") return { start: today, end: today };
  if (horizon === "week") {
    const start = startOfWeek(today);
    return { start, end: addDays(start, 6) };
  }
  const date = parseKey(today);
  if (horizon === "month") {
    const start = todayKey(new Date(date.getFullYear(), date.getMonth(), 1));
    const end = todayKey(new Date(date.getFullYear(), date.getMonth() + 1, 0));
    return { start, end };
  }
  const year = date.getFullYear();
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function rangeLabel(start: string, end: string): string {
  const from = parseKey(start);
  const to = parseKey(end);
  const sameYear = from.getFullYear() === to.getFullYear();
  if (start === end) {
    return from.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  const left = from.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });
  const right = to.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${left} – ${right}`;
}

export function timingLabel(goal: Pick<Goal, "start" | "end">, today = todayKey()): string {
  if (today < goal.start) {
    const days = daySpan(today, goal.start);
    return days === 1 ? "Starts tomorrow" : `Starts in ${days} days`;
  }
  if (today > goal.end) return "Ended";
  if (goal.start === goal.end && today === goal.start) return "Today";
  const left = daySpan(today, goal.end);
  if (left === 0) return "Last day";
  if (left === 1) return "1 day left";
  return `${left} days left`;
}

function daySpan(from: string, to: string): number {
  const ms = parseKey(to).getTime() - parseKey(from).getTime();
  return Math.round(ms / 86400000);
}

export function countedSteps(goal: Pick<Goal, "steps">): GoalStep[] {
  return goal.steps.filter((step) => step.text.trim().length > 0);
}

export function stepProgress(goal: Pick<Goal, "steps">): { done: number; total: number } {
  const steps = countedSteps(goal);
  return { done: steps.filter((step) => step.done).length, total: steps.length };
}

function asHorizon(value: unknown): Horizon | null {
  return value === "day" || value === "week" || value === "month" || value === "year" ? value : null;
}

function coerceStep(input: unknown): GoalStep | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<GoalStep>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  if (typeof raw.text !== "string") return null;
  return { id: raw.id, text: raw.text.slice(0, 120), done: Boolean(raw.done) };
}

export function coerceGoal(input: unknown): Goal | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<Goal>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  const horizon = asHorizon(raw.horizon);
  if (!horizon) return null;
  if (typeof raw.start !== "string" || !DATE_KEY.test(raw.start)) return null;
  if (typeof raw.end !== "string" || !DATE_KEY.test(raw.end)) return null;
  const start = raw.start <= raw.end ? raw.start : raw.end;
  const end = raw.start <= raw.end ? raw.end : raw.start;
  const steps = Array.isArray(raw.steps) ? raw.steps.map(coerceStep).filter((step): step is GoalStep => step !== null) : [];
  return {
    id: raw.id,
    title: typeof raw.title === "string" ? raw.title.slice(0, 80) : "",
    horizon,
    start,
    end,
    outcome: typeof raw.outcome === "string" ? raw.outcome.slice(0, 400) : "",
    notes: typeof raw.notes === "string" ? raw.notes.slice(0, 500) : "",
    steps: steps.slice(0, 30),
    at: typeof raw.at === "number" && Number.isFinite(raw.at) ? raw.at : Date.now(),
  };
}

export function coerceGoalList(input: unknown): Goal[] {
  if (!Array.isArray(input)) return [];
  return input.map(coerceGoal).filter((goal): goal is Goal => goal !== null);
}

export function readGoals(input: unknown): Goal[] | null {
  if (!input || typeof input !== "object" || !("goals" in input)) return null;
  const raw = (input as { goals: unknown }).goals;
  if (!Array.isArray(raw)) return null;
  return raw.map(coerceGoal).filter((goal): goal is Goal => goal !== null);
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  coerceHabit,
  normalizeSchedule,
  todayKey,
  writeLog,
  type Habit,
  type Schedule,
} from "@/lib/habits";
import { coerceWorkEntry, type WorkEntry } from "@/lib/work-log";
import {
  clampSleepGoal,
  coerceSleepEntry,
  type SleepDraft,
  type SleepEntry,
} from "@/lib/sleep";
import { coerceGoal, horizonWindow, type Goal, type Horizon } from "@/lib/goals";
import { coerceLife, type LifeCalendar } from "@/lib/life";
import { coerceSchoolTask, type SchoolDraft, type SchoolTask } from "@/lib/school";
import {
  emptyPulse,
  pickPulse,
  readLocalPulse,
  writeLocalPulse,
  type PulseData,
} from "@/lib/pulse-data";
import { loadPulse, savePulse } from "@/lib/pulse-sync";

export type HabitDraft = {
  name: string;
  description: string;
  icon: string;
  schedule: Schedule;
};

type Persisted = PulseData;

type HabitsApi = {
  ready: boolean;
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
  addHabit: (draft: HabitDraft) => string;
  updateHabit: (id: string, draft: HabitDraft) => void;
  toggleDay: (id: string, key: string) => void;
  setDay: (id: string, key: string, done: boolean, note: string) => void;
  addSpot: (habitId: string, name: string) => string;
  renameSpot: (habitId: string, spotId: string, name: string) => void;
  deleteSpot: (habitId: string, spotId: string) => void;
  toggleSpot: (habitId: string, spotId: string, key: string) => void;
  setSpotDay: (habitId: string, spotId: string, key: string, done: boolean, note: string) => void;
  setArchived: (id: string, archived: boolean) => void;
  deleteHabit: (id: string) => void;
  setShowArchived: (show: boolean) => void;
  replaceHabits: (
    habits: Habit[],
    workLogs?: WorkEntry[] | null,
    sleepLogs?: SleepEntry[] | null,
    sleepGoal?: number | null,
    goals?: Goal[] | null,
    life?: LifeCalendar | null,
    schoolTasks?: SchoolTask[] | null,
  ) => void;
  addWork: (draft: { date: string; title: string; minutes: number; note: string }) => string;
  updateWork: (id: string, draft: { date: string; title: string; minutes: number; note: string }) => void;
  deleteWork: (id: string) => void;
  startTimer: () => void;
  stopTimer: () => number | null;
  addSleep: (draft: SleepDraft) => string;
  updateSleep: (id: string, draft: SleepDraft) => void;
  deleteSleep: (id: string) => void;
  setSleepGoal: (minutes: number) => void;
  startBed: () => void;
  cancelBed: () => void;
  stopBed: () => number | null;
  addGoal: (horizon: Horizon) => string;
  updateGoal: (id: string, patch: Partial<Omit<Goal, "id" | "at">>) => void;
  deleteGoal: (id: string) => void;
  setLife: (birthday: string, span: number) => void;
  setLifeMark: (year: number, week: number, title: string) => void;
  addSchool: (draft: SchoolDraft) => string;
  updateSchool: (id: string, draft: SchoolDraft) => void;
  deleteSchool: (id: string) => void;
  toggleSchool: (id: string) => void;
};

const HabitsContext = createContext<HabitsApi | null>(null);

export function HabitsProvider({ children }: { children: ReactNode }) {
  const [state, setStateRaw] = useState<Persisted | null>(null);
  const hydrated = useRef(false);
  const setState = useCallback((updater: (prev: Persisted | null) => Persisted | null) => {
    setStateRaw((prev) => {
      const next = updater(prev);
      if (!next || next === prev) return next;
      return { ...next, updatedAt: Date.now() };
    });
  }, []);

  useEffect(() => {
    let cancel = false;
    const local = readLocalPulse();
    void (async () => {
      let remote: PulseData | null = null;
      let remoteOk = false;
      try {
        remote = await loadPulse();
        remoteOk = true;
      } catch {
        remote = null;
      }
      if (cancel) return;
      const chosen = pickPulse(local, remoteOk ? remote : local);
      setStateRaw(chosen);
      hydrated.current = true;
      try {
        writeLocalPulse(chosen);
      } catch {
        /* keep going even if this browser blocks storage */
      }
      if (remoteOk && (!remote || chosen.updatedAt > remote.updatedAt)) {
        void savePulse({ data: chosen }).catch(() => {});
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (!state || !hydrated.current) return;
    try {
      writeLocalPulse(state);
    } catch {
      /* private mode / full storage — the server copy still updates */
    }
    const timer = window.setTimeout(() => {
      void savePulse({ data: state }).catch(() => {});
    }, 400);
    return () => window.clearTimeout(timer);
  }, [state]);

  const addHabit = useCallback((draft: HabitDraft) => {
    const id = crypto.randomUUID();
    setState((prev) => {
      if (!prev) return prev;
      const order = prev.habits.reduce((max, habit) => Math.max(max, habit.order), -1) + 1;
      const habit: Habit = {
        id,
        name: draft.name.trim().slice(0, 40),
        description: draft.description.trim().slice(0, 180),
        icon: draft.icon,
        createdAt: todayKey(),
        archived: false,
        schedule: normalizeSchedule(draft.schedule),
        logs: {},
        spots: [],
        order,
      };
      return { ...prev, habits: [...prev.habits, habit] };
    });
    return id;
  }, []);

  const updateHabit = useCallback((id: string, draft: HabitDraft) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) =>
          habit.id === id
            ? {
                ...habit,
                name: draft.name.trim().slice(0, 40),
                description: draft.description.trim().slice(0, 180),
                icon: draft.icon,
                schedule: normalizeSchedule(draft.schedule),
              }
            : habit,
        ),
      };
    });
  }, []);

  const toggleDay = useCallback((id: string, key: string) => {
    if (key > todayKey()) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) => {
          if (habit.id !== id) return habit;
          const current = habit.logs[key];
          return { ...habit, logs: writeLog(habit.logs, key, !current?.done, current?.note) };
        }),
      };
    });
  }, []);

  const setDay = useCallback((id: string, key: string, done: boolean, note: string) => {
    if (key > todayKey()) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) =>
          habit.id === id ? { ...habit, logs: writeLog(habit.logs, key, done, note) } : habit,
        ),
      };
    });
  }, []);

  const addSpot = useCallback((habitId: string, name: string) => {
    const clean = name.trim().slice(0, 40);
    const id = crypto.randomUUID();
    if (!clean) return "";
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) => {
          if (habit.id !== habitId || habit.spots.length >= 12) return habit;
          return { ...habit, spots: [...habit.spots, { id, name: clean, logs: {} }] };
        }),
      };
    });
    return id;
  }, []);

  const renameSpot = useCallback((habitId: string, spotId: string, name: string) => {
    const clean = name.trim().slice(0, 40);
    if (!clean) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) =>
          habit.id === habitId
            ? { ...habit, spots: habit.spots.map((spot) => (spot.id === spotId ? { ...spot, name: clean } : spot)) }
            : habit,
        ),
      };
    });
  }, []);

  const deleteSpot = useCallback((habitId: string, spotId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) =>
          habit.id === habitId ? { ...habit, spots: habit.spots.filter((spot) => spot.id !== spotId) } : habit,
        ),
      };
    });
  }, []);

  const toggleSpot = useCallback((habitId: string, spotId: string, key: string) => {
    if (key > todayKey()) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) => {
          if (habit.id !== habitId) return habit;
          return {
            ...habit,
            spots: habit.spots.map((spot) => {
              if (spot.id !== spotId) return spot;
              const current = spot.logs[key];
              return { ...spot, logs: writeLog(spot.logs, key, !current?.done, current?.note) };
            }),
          };
        }),
      };
    });
  }, []);

  const setSpotDay = useCallback((habitId: string, spotId: string, key: string, done: boolean, note: string) => {
    if (key > todayKey()) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) => {
          if (habit.id !== habitId) return habit;
          return {
            ...habit,
            spots: habit.spots.map((spot) =>
              spot.id === spotId ? { ...spot, logs: writeLog(spot.logs, key, done, note) } : spot,
            ),
          };
        }),
      };
    });
  }, []);

  const setArchived = useCallback((id: string, archived: boolean) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: prev.habits.map((habit) => (habit.id === id ? { ...habit, archived } : habit)),
      };
    });
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => (prev ? { ...prev, habits: prev.habits.filter((habit) => habit.id !== id) } : prev));
  }, []);

  const setShowArchived = useCallback((showArchived: boolean) => {
    setState((prev) => (prev ? { ...prev, showArchived } : prev));
  }, []);

  const replaceHabits = useCallback(
    (habits: Habit[], workLogs?: WorkEntry[] | null, sleepLogs?: SleepEntry[] | null, sleepGoal?: number | null, goals?: Goal[] | null, life?: LifeCalendar | null, schoolTasks?: SchoolTask[] | null) => {
      const clean = habits
        .map((habit, index) => coerceHabit(habit, index))
        .filter((habit): habit is Habit => habit !== null);
      const cleanLogs = workLogs?.map(coerceWorkEntry).filter((entry): entry is WorkEntry => entry !== null);
      const cleanSleep = sleepLogs?.map(coerceSleepEntry).filter((entry): entry is SleepEntry => entry !== null);
      const cleanGoals = goals?.map(coerceGoal).filter((goal): goal is Goal => goal !== null);
      const goalMinutes = sleepGoal == null ? null : clampSleepGoal(sleepGoal);
      const nextLife = life === undefined ? undefined : life === null ? null : coerceLife(life);
      const cleanSchool = schoolTasks?.map(coerceSchoolTask).filter((task): task is SchoolTask => task !== null);
      setState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          habits: clean,
          workLogs: cleanLogs ?? prev.workLogs,
          sleepLogs: cleanSleep ?? prev.sleepLogs,
          sleepGoal: goalMinutes ?? prev.sleepGoal,
          goals: cleanGoals ?? prev.goals,
          life: nextLife === undefined ? prev.life : nextLife,
          schoolTasks: cleanSchool ?? prev.schoolTasks,
        };
      });
    },
    [],
  );

  const addWork = useCallback((draft: { date: string; title: string; minutes: number; note: string }) => {
    const id = crypto.randomUUID();
    const entry = coerceWorkEntry({
      id,
      date: draft.date,
      title: draft.title,
      minutes: draft.minutes,
      note: draft.note,
      at: Date.now(),
    });
    if (!entry) return id;
    setState((prev) => (prev ? { ...prev, workLogs: [entry, ...prev.workLogs] } : prev));
    return id;
  }, []);

  const updateWork = useCallback((id: string, draft: { date: string; title: string; minutes: number; note: string }) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        workLogs: prev.workLogs.map((entry) => {
          if (entry.id !== id) return entry;
          return (
            coerceWorkEntry({ ...entry, ...draft, id: entry.id, at: entry.at }) ?? entry
          );
        }),
      };
    });
  }, []);

  const deleteWork = useCallback((id: string) => {
    setState((prev) => (prev ? { ...prev, workLogs: prev.workLogs.filter((entry) => entry.id !== id) } : prev));
  }, []);

  const startTimer = useCallback(() => {
    setState((prev) => (prev && prev.timerStartedAt === null ? { ...prev, timerStartedAt: Date.now() } : prev));
  }, []);

  const stopTimer = useCallback(() => {
    const started = state?.timerStartedAt ?? null;
    if (started === null) return null;
    setState((prev) => (prev ? { ...prev, timerStartedAt: null } : prev));
    return started;
  }, [state]);

  const addSleep = useCallback((draft: SleepDraft) => {
    const id = crypto.randomUUID();
    const entry = coerceSleepEntry({ ...draft, id, at: Date.now() });
    if (!entry) return id;
    setState((prev) => (prev ? { ...prev, sleepLogs: [entry, ...prev.sleepLogs] } : prev));
    return id;
  }, []);

  const updateSleep = useCallback((id: string, draft: SleepDraft) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sleepLogs: prev.sleepLogs.map((entry) => {
          if (entry.id !== id) return entry;
          return coerceSleepEntry({ ...entry, ...draft, id: entry.id, at: entry.at }) ?? entry;
        }),
      };
    });
  }, []);

  const deleteSleep = useCallback((id: string) => {
    setState((prev) => (prev ? { ...prev, sleepLogs: prev.sleepLogs.filter((entry) => entry.id !== id) } : prev));
  }, []);

  const setSleepGoal = useCallback((minutes: number) => {
    const goal = clampSleepGoal(minutes);
    if (goal === null) return;
    setState((prev) => (prev ? { ...prev, sleepGoal: goal } : prev));
  }, []);

  const startBed = useCallback(() => {
    setState((prev) => (prev && prev.bedtimeAt === null ? { ...prev, bedtimeAt: Date.now() } : prev));
  }, []);

  const cancelBed = useCallback(() => {
    setState((prev) => (prev ? { ...prev, bedtimeAt: null } : prev));
  }, []);

  const stopBed = useCallback(() => {
    const started = state?.bedtimeAt ?? null;
    if (started === null) return null;
    setState((prev) => (prev ? { ...prev, bedtimeAt: null } : prev));
    return started;
  }, [state]);

  const addGoal = useCallback((horizon: Horizon) => {
    const id = crypto.randomUUID();
    const window = horizonWindow(horizon);
    const goal = coerceGoal({
      id,
      title: "",
      horizon,
      start: window.start,
      end: window.end,
      outcome: "",
      notes: "",
      steps: [],
      at: Date.now(),
    });
    if (!goal) return id;
    setState((prev) => (prev ? { ...prev, goals: [goal, ...prev.goals] } : prev));
    return id;
  }, []);

  const updateGoal = useCallback((id: string, patch: Partial<Omit<Goal, "id" | "at">>) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        goals: prev.goals.map((goal) => {
          if (goal.id !== id) return goal;
          return coerceGoal({ ...goal, ...patch, id: goal.id, at: goal.at }) ?? goal;
        }),
      };
    });
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => (prev ? { ...prev, goals: prev.goals.filter((goal) => goal.id !== id) } : prev));
  }, []);

  const setLife = useCallback((birthday: string, span: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const life = coerceLife({ birthday, span, marks: prev.life?.marks ?? [] });
      if (!life) return prev;
      return { ...prev, life };
    });
  }, []);

  const setLifeMark = useCallback((year: number, week: number, title: string) => {
    const clean = title.trim().slice(0, 80);
    setState((prev) => {
      if (!prev?.life) return prev;
      const existing = prev.life.marks.find((mark) => mark.year === year && mark.week === week);
      const marks = prev.life.marks.filter((mark) => !(mark.year === year && mark.week === week));
      if (clean) {
        marks.push({ id: existing?.id ?? crypto.randomUUID(), year, week, title: clean });
        marks.sort((a, b) => a.year - b.year || a.week - b.week);
      }
      const life = coerceLife({ ...prev.life, marks });
      if (!life) return prev;
      return { ...prev, life };
    });
  }, []);

  const addSchool = useCallback((draft: SchoolDraft) => {
    const id = crypto.randomUUID();
    const task = coerceSchoolTask({ ...draft, id, done: false, at: Date.now() });
    if (!task) return id;
    setState((prev) => (prev ? { ...prev, schoolTasks: [task, ...prev.schoolTasks] } : prev));
    return id;
  }, []);

  const updateSchool = useCallback((id: string, draft: SchoolDraft) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        schoolTasks: prev.schoolTasks.map((task) => {
          if (task.id !== id) return task;
          return coerceSchoolTask({ ...task, ...draft, id: task.id, done: task.done, at: task.at }) ?? task;
        }),
      };
    });
  }, []);

  const deleteSchool = useCallback((id: string) => {
    setState((prev) => (prev ? { ...prev, schoolTasks: prev.schoolTasks.filter((task) => task.id !== id) } : prev));
  }, []);

  const toggleSchool = useCallback((id: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        schoolTasks: prev.schoolTasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
      };
    });
  }, []);

  const value = useMemo<HabitsApi>(
    () => ({
      ready: state !== null,
      habits: state?.habits ?? [],
      showArchived: state?.showArchived ?? false,
      workLogs: state?.workLogs ?? [],
      timerStartedAt: state?.timerStartedAt ?? null,
      sleepLogs: state?.sleepLogs ?? [],
      sleepGoal: state?.sleepGoal ?? emptyPulse().sleepGoal,
      bedtimeAt: state?.bedtimeAt ?? null,
      goals: state?.goals ?? [],
      life: state?.life ?? null,
      schoolTasks: state?.schoolTasks ?? [],
      addHabit,
      updateHabit,
      toggleDay,
      setDay,
      addSpot,
      renameSpot,
      deleteSpot,
      toggleSpot,
      setSpotDay,
      setArchived,
      deleteHabit,
      setShowArchived,
      replaceHabits,
      addWork,
      updateWork,
      deleteWork,
      startTimer,
      stopTimer,
      addSleep,
      updateSleep,
      deleteSleep,
      setSleepGoal,
      startBed,
      cancelBed,
      stopBed,
      addGoal,
      updateGoal,
      deleteGoal,
      setLife,
      setLifeMark,
      addSchool,
      updateSchool,
      deleteSchool,
      toggleSchool,
    }),
    [
      state,
      addHabit,
      updateHabit,
      toggleDay,
      setDay,
      addSpot,
      renameSpot,
      deleteSpot,
      toggleSpot,
      setSpotDay,
      setArchived,
      deleteHabit,
      setShowArchived,
      replaceHabits,
      addWork,
      updateWork,
      deleteWork,
      startTimer,
      stopTimer,
      addSleep,
      updateSleep,
      deleteSleep,
      setSleepGoal,
      startBed,
      cancelBed,
      stopBed,
      addGoal,
      updateGoal,
      deleteGoal,
      setLife,
      setLifeMark,
      addSchool,
      updateSchool,
      deleteSchool,
      toggleSchool,
    ],
  );

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

export function useHabits(): HabitsApi {
  const value = useContext(HabitsContext);
  if (!value) throw new Error("useHabits must be used within HabitsProvider");
  return value;
}

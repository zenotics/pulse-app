import { Link, useRouterState } from "@tanstack/react-router";
import { Activity, CalendarDays, Clock, GraduationCap, Moon, Target } from "lucide-react";
import { cn } from "@/lib/cn";

const tabClass = "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium leading-none";

export function TabBar() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const onWork = path === "/work" || path.startsWith("/work/");
  const onSleep = path === "/sleep" || path.startsWith("/sleep/");
  const onGoals = path === "/goals" || path.startsWith("/goals/");
  const onLife = path === "/life" || path.startsWith("/life/");
  const onSchool = path === "/school" || path.startsWith("/school/");
  const onHabits = !onWork && !onSleep && !onGoals && !onLife && !onSchool;

  return (
    <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-lg -translate-x-1/2 border-t border-line bg-bg">
      <div className="grid grid-cols-6 pb-safe">
        <Link to="/" className={cn(tabClass, onHabits ? "text-coral" : "text-muted")}>
          <Activity className="size-5" aria-hidden="true" />
          Habits
        </Link>
        <Link to="/work" className={cn(tabClass, onWork ? "text-coral" : "text-muted")}>
          <Clock className="size-5" aria-hidden="true" />
          Work
        </Link>
        <Link to="/sleep" className={cn(tabClass, onSleep ? "text-coral" : "text-muted")}>
          <Moon className="size-5" aria-hidden="true" />
          Sleep
        </Link>
        <Link to="/goals" className={cn(tabClass, onGoals ? "text-coral" : "text-muted")}>
          <Target className="size-5" aria-hidden="true" />
          Goals
        </Link>
        <Link to="/school" className={cn(tabClass, onSchool ? "text-coral" : "text-muted")}>
          <GraduationCap className="size-5" aria-hidden="true" />
          School
        </Link>
        <Link to="/life" className={cn(tabClass, onLife ? "text-coral" : "text-muted")}>
          <CalendarDays className="size-5" aria-hidden="true" />
          Life
        </Link>
      </div>
    </nav>
  );
}

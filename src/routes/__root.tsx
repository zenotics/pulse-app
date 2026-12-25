import { createRootRoute, Outlet } from "@tanstack/react-router";
import { HabitsProvider } from "@/lib/habit-store";

export const Route = createRootRoute({
  component: () => (
    <HabitsProvider>
      <Outlet />
    </HabitsProvider>
  ),
});

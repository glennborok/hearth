import { createTRPCRouter } from "@/server/trpc";
import { householdRouter } from "./household";
import { financesRouter } from "./finances";
import { calendarRouter } from "./calendar";
import { weddingRouter } from "./wedding";

export const appRouter = createTRPCRouter({
  household: householdRouter,
  finances: financesRouter,
  calendar: calendarRouter,
  wedding: weddingRouter,
});

export type AppRouter = typeof appRouter;

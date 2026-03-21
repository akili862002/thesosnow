import { TRPCError } from "@trpc/server";
import { t } from "./t";
import type { Context } from "./context";
import { createContext } from "./context";
import { timingMiddleware } from "./middlewares/timing.middleware";

export { t, createContext };
export type { Context };

export const publicProcedure = t.procedure.use(timingMiddleware);

// DO NOT REMOVE this comment bellow. It's used by the turbo generator to append new controllers
/// CONTROLLERS_IMPORTS
import { t } from "./trpc";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import { victimController } from "./modules/victim/victim.controller";
import { locationController } from "./modules/location/location.controller";
import { markerController } from "./modules/marker/marker.controller";
import { conversationController } from "./modules/conversation/conversation.controller";
import { vehicleController } from "./modules/vehicle/vehicle.controller";
import { rescuerController } from "./modules/rescuer/rescuer.controller";
import { rescuePlanController } from "./modules/rescue-plan/rescue-plan.controller";

export { webhookRouter } from "./modules/webhook/webhook.router";

export const appRouter = t.router({
  victim: victimController,
  location: locationController,
  marker: markerController,
  conversation: conversationController,
  vehicle: vehicleController,
  rescuer: rescuerController,
  rescuePlan: rescuePlanController,
  /// ADD_NEW_MODULES_HERE
});

export type AppRouter = typeof appRouter;

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

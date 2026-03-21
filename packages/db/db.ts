import { drizzle } from "drizzle-orm/bun-sql";
import { SQL } from "bun";

import * as victimsSchema from "./schemas/victim.schema";
import * as locationSchema from "./schemas/location.schema";
import * as markerSchema from "./schemas/marker.schema";
import * as labelSchema from "./schemas/label.schema";
import * as vehicleSchema from "./schemas/vehicle.schema";
import * as rescuerSchema from "./schemas/rescuer.schema";
import * as rescuePlanSchema from "./schemas/rescue-plan.schema";

export { genderEnumValues } from "./schemas/victim.schema";
export {
  rescuerRoleEnumValues,
  rescuerStatusEnumValues,
  rescuerExperienceLevelEnumValues,
} from "./schemas/rescuer.schema";
export { rescuePlanStatusEnumValues, rescuePlanPriorityEnumValues } from "./schemas/rescue-plan.schema";
export type {
  RescuerRoleEnumValues,
  RescuerStatusEnumValues,
  RescuerExperienceLevelEnumValues,
} from "./schemas/rescuer.schema";

const schema = {
  ...victimsSchema,
  ...locationSchema,
  ...markerSchema,
  ...labelSchema,
  ...vehicleSchema,
  ...rescuerSchema,
  ...rescuePlanSchema,
};

export const tables = schema;
type Schema = typeof schema;

const client = new SQL(process.env.DATABASE_URL!);

export const db = drizzle<Schema>({ client, schema });

export type Database = typeof db;

export type { EmergencyLevelEnum } from "./schemas/location.schema";

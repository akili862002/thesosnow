import { pgTable, uuid, text, pgEnum } from "drizzle-orm/pg-core";
import { timestamps } from "./share";

export const rescuerRoleEnum = pgEnum("rescuer_role", [
  "medic",
  "diver",
  "firefighter",
  "mountain_rescue",
  "logistics",
  "coordinator",
]);

export const rescuerStatusEnum = pgEnum("rescuer_status", [
  "available",
  "on_mission",
  "off_duty",
  "injured",
]);

export const rescuerExperienceLevelEnum = pgEnum("rescuer_experience_level", [
  "junior",
  "intermediate",
  "senior",
  "lead",
]);

export const rescuerRoleEnumValues = rescuerRoleEnum.enumValues;
export const rescuerStatusEnumValues = rescuerStatusEnum.enumValues;
export const rescuerExperienceLevelEnumValues =
  rescuerExperienceLevelEnum.enumValues;

export type RescuerRoleEnumValues = typeof rescuerRoleEnumValues;
export type RescuerStatusEnumValues = typeof rescuerStatusEnumValues;
export type RescuerExperienceLevelEnumValues =
  typeof rescuerExperienceLevelEnumValues;

export const rescuer = pgTable("rescuer", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  secondaryPhone: text("secondary_phone"),
  email: text("email"),
  address: text("address"),
  role: rescuerRoleEnum("role"),
  status: rescuerStatusEnum("status").default("available"),
  experienceLevel: rescuerExperienceLevelEnum("experience_level"),
  certifications: text("certifications").array(),
  region: text("region"),
  avatarUrl: text("avatar_url"),
  note: text("note"),
  ...timestamps,
});

export type Rescuer = typeof rescuer.$inferSelect;

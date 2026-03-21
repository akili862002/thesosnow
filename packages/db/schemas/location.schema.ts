import { pgEnum, pgTable, real, text, uuid } from "drizzle-orm/pg-core";
import { victim } from "./victim.schema";
import { relations } from "drizzle-orm";
import { label } from "./label.schema";
import { timestamps } from "./share";

export const emergencyLevelEnum = pgEnum("emergency_level", [
  "critical",
  "high",
  "medium",
]);
export const emergencyLevelEnumValues = emergencyLevelEnum.enumValues;
export type EmergencyLevelEnumValues = typeof emergencyLevelEnumValues;
export type EmergencyLevelEnum = EmergencyLevelEnumValues[number];

export const location = pgTable("location", {
  id: uuid("id").primaryKey().defaultRandom(),
  summary: text("summary"),
  note: text("note"),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  address: text("address"),
  emergencyLevel: emergencyLevelEnum("emergency_level").default("medium"),
  tags: text("tags").array(),
  labelId: uuid("label_id").references(() => label.id, {
    onDelete: "set null",
  }),
  ...timestamps,
});

export type Location = typeof location.$inferSelect;

export const locationRelations = relations(location, ({ one, many }) => ({
  victims: many(victim),
  label: one(label, {
    fields: [location.labelId],
    references: [label.id],
  }),
}));

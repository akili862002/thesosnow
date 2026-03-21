import { relations } from "drizzle-orm";
import { pgTable, uuid, text, integer, pgEnum } from "drizzle-orm/pg-core";
import { location } from "./location.schema";
import { timestamps } from "./share";

export const genderEnum = pgEnum("gender", ["male", "female", "other"]);
export const genderEnumValues = genderEnum.enumValues;
export type GenderEnumValues = typeof genderEnumValues;

export const victim = pgTable("victim", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullname: text("fullname").notNull(),
  phone: text("phone").unique(),
  phone2: text("phone2"),
  email: text("email"),
  age: integer("age"),
  gender: genderEnum("gender"),
  note: text("note"),
  facebookURL: text("facebook_url"),
  addressText: text("address"),
  conversations: text("conversations").array(),
  locationId: uuid("location_id").references(() => location.id, {
    onDelete: "set null",
  }),
  ...timestamps,
});

export type Victim = typeof victim.$inferSelect;

export const victimTag = pgTable("victim_tag", {
  id: uuid("id").primaryKey().defaultRandom(),
  victimId: uuid("victim_id").references(() => victim.id, {
    onDelete: "cascade",
  }),
  name: text("name").notNull(),
  color: text("color").notNull(),
  icon: text("icon"),
  description: text("description"),
  ...timestamps,
});

export const victimRelations = relations(victim, ({ many, one }) => ({
  location: one(location, {
    fields: [victim.locationId],
    references: [location.id],
  }),
  tags: many(victimTag),
}));

export const victimTagRelations = relations(victimTag, ({ one }) => ({
  victim: one(victim, {
    fields: [victimTag.victimId],
    references: [victim.id],
  }),
}));

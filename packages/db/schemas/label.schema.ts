import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./share";
import { relations } from "drizzle-orm";
import { location } from "./location.schema";

export const label = pgTable("label", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  color: text("color").notNull(),
  icon: text("icon"),
  description: text("description"),
  ...timestamps,
});
export const labelRelations = relations(label, ({ one }) => ({
  location: one(location),
}));

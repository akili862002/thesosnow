import { pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./share";

export const vehicle = pgTable("vehicle", {
  id: uuid("id").primaryKey().defaultRandom(),
  image: text("image"),
  name: text("name"),
  note: text("note"),
  tags: text("tags").array().default([]),
  ...timestamps,
});

export type Vehicle = typeof vehicle.$inferSelect;

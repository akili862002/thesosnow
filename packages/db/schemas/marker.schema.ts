import {
  boolean,
  json,
  pgEnum,
  pgTable,
  real,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { timestamps } from "./share";

export const markerTypeEnum = pgEnum("marker_type", ["mark", "area"]);

export const marker = pgTable("marker", {
  id: uuid("id").primaryKey().defaultRandom(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  note: text("note"),
  name: text("name"),
  color: text("color"),
  fillOpacity: real("fill_opacity"),
  // If type is "area"
  isClosedPath: boolean("is_closed_path"),
  // If type is "area", then paths is an array of [number, number] arrays
  paths: json("paths").$type<[number, number][]>(),
  markType: text("mark_type"),
  type: markerTypeEnum("type").notNull(),
  ...timestamps,
});

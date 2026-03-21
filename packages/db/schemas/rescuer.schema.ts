import { pgTable, uuid, text } from "drizzle-orm/pg-core";
import { timestamps } from "./share";

export const rescuer = pgTable("rescuer", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  secondaryPhone: text("secondary_phone"),
  email: text("email"),
  address: text("address"),
  tags: text("tags"),
  note: text("note"),
  ...timestamps,
});

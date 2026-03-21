ALTER TABLE "location" DROP CONSTRAINT "location_victim_id_victim_id_fk";
--> statement-breakpoint
ALTER TABLE "location" ADD CONSTRAINT "location_victim_id_victim_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."victim"("id") ON DELETE cascade ON UPDATE no action;
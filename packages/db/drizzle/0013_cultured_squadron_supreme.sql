ALTER TABLE "location" DROP CONSTRAINT "location_victim_id_victim_id_fk";
--> statement-breakpoint
ALTER TABLE "victim_tag" DROP CONSTRAINT "victim_tag_victim_id_victim_id_fk";
--> statement-breakpoint
ALTER TABLE "victim" ADD COLUMN "location_id" uuid;--> statement-breakpoint
ALTER TABLE "victim" ADD CONSTRAINT "victim_location_id_location_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."location"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "victim_tag" ADD CONSTRAINT "victim_tag_victim_id_victim_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."victim"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location" DROP COLUMN "victim_id";
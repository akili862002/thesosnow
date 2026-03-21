DROP TABLE "rescue_plan_victim";
--> statement-breakpoint
CREATE TABLE "rescue_plan_location" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"location_id" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rescue_plan_location" ADD CONSTRAINT "rescue_plan_location_plan_id_rescue_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."rescue_plan"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "rescue_plan_location" ADD CONSTRAINT "rescue_plan_location_location_id_location_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."location"("id") ON DELETE cascade ON UPDATE no action;

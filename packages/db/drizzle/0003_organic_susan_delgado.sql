CREATE TYPE "public"."location_status" AS ENUM('active', 'safe');--> statement-breakpoint

--> statement-breakpoint
ALTER TABLE "location" ADD COLUMN "status" "location_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "location" ADD COLUMN "is_resolved" boolean DEFAULT false NOT NULL;--> statement-breakpoint
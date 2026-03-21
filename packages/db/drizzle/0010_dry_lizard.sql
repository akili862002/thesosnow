ALTER TABLE "marker" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "marker" ADD COLUMN "fill_opacity" real;--> statement-breakpoint
ALTER TABLE "marker" ADD COLUMN "is_closed_path" boolean;--> statement-breakpoint
ALTER TABLE "marker" DROP COLUMN "fill";--> statement-breakpoint
ALTER TABLE "marker" DROP COLUMN "stroke";
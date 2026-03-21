DO $$ BEGIN CREATE TYPE "public"."rescue_plan_priority" AS ENUM('low', 'medium', 'high', 'critical'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."rescue_plan_status" AS ENUM('draft', 'active', 'completed', 'cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."rescuer_experience_level" AS ENUM('junior', 'intermediate', 'senior', 'lead'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."rescuer_role" AS ENUM('medic', 'diver', 'firefighter', 'mountain_rescue', 'logistics', 'coordinator'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."rescuer_status" AS ENUM('available', 'on_mission', 'off_duty', 'injured'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "rescue_plan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" "rescue_plan_status" DEFAULT 'draft' NOT NULL,
	"priority" "rescue_plan_priority" DEFAULT 'medium' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "rescue_plan_rescuer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"rescuer_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "rescue_plan_vehicle" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "rescue_plan_victim" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"victim_id" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN IF NOT EXISTS "role" "rescuer_role";--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN IF NOT EXISTS "status" "rescuer_status" DEFAULT 'available';--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN IF NOT EXISTS "experience_level" "rescuer_experience_level";--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN IF NOT EXISTS "certifications" text[];--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN IF NOT EXISTS "region" text;--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN IF NOT EXISTS "avatar_url" text;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "rescue_plan_rescuer" ADD CONSTRAINT "rescue_plan_rescuer_plan_id_rescue_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."rescue_plan"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "rescue_plan_rescuer" ADD CONSTRAINT "rescue_plan_rescuer_rescuer_id_rescuer_id_fk" FOREIGN KEY ("rescuer_id") REFERENCES "public"."rescuer"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "rescue_plan_vehicle" ADD CONSTRAINT "rescue_plan_vehicle_plan_id_rescue_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."rescue_plan"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "rescue_plan_vehicle" ADD CONSTRAINT "rescue_plan_vehicle_vehicle_id_vehicle_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicle"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "rescue_plan_victim" ADD CONSTRAINT "rescue_plan_victim_plan_id_rescue_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."rescue_plan"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "rescue_plan_victim" ADD CONSTRAINT "rescue_plan_victim_victim_id_victim_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."victim"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "rescuer" DROP COLUMN "tags"; EXCEPTION WHEN undefined_column THEN NULL; END $$;

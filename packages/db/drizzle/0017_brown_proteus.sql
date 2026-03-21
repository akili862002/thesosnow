CREATE TYPE "public"."rescuer_experience_level" AS ENUM('junior', 'intermediate', 'senior', 'lead');--> statement-breakpoint
CREATE TYPE "public"."rescuer_role" AS ENUM('medic', 'diver', 'firefighter', 'mountain_rescue', 'logistics', 'coordinator');--> statement-breakpoint
CREATE TYPE "public"."rescuer_status" AS ENUM('available', 'on_mission', 'off_duty', 'injured');--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN "role" "rescuer_role";--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN "status" "rescuer_status" DEFAULT 'available';--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN "experience_level" "rescuer_experience_level";--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN "certifications" text[];--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN "region" text;--> statement-breakpoint
ALTER TABLE "rescuer" ADD COLUMN "avatar_url" text;--> statement-breakpoint
ALTER TABLE "rescuer" DROP COLUMN "tags";
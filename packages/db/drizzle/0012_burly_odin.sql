CREATE TYPE "public"."emergency_level" AS ENUM('critical', 'high', 'medium');--> statement-breakpoint
ALTER TABLE "location" ADD COLUMN "emergency_level" "emergency_level" DEFAULT 'medium';
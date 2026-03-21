CREATE TYPE "public"."emergency_level" AS ENUM('critical', 'high', 'medium');--> statement-breakpoint
CREATE TYPE "public"."marker_type" AS ENUM('mark', 'area');--> statement-breakpoint
CREATE TYPE "public"."rescue_plan_priority" AS ENUM('low', 'medium', 'high', 'critical');--> statement-breakpoint
CREATE TYPE "public"."rescue_plan_status" AS ENUM('draft', 'active', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."rescuer_experience_level" AS ENUM('junior', 'intermediate', 'senior', 'lead');--> statement-breakpoint
CREATE TYPE "public"."rescuer_role" AS ENUM('medic', 'diver', 'firefighter', 'mountain_rescue', 'logistics', 'coordinator');--> statement-breakpoint
CREATE TYPE "public"."rescuer_status" AS ENUM('available', 'on_mission', 'off_duty', 'injured');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female', 'other');--> statement-breakpoint
CREATE TABLE "label" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"icon" text,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "location" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"summary" text,
	"note" text,
	"lat" real NOT NULL,
	"lng" real NOT NULL,
	"address" text,
	"emergency_level" "emergency_level" DEFAULT 'medium',
	"tags" text[],
	"label_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "marker" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL,
	"note" text,
	"name" text,
	"color" text,
	"fill_opacity" real,
	"is_closed_path" boolean,
	"paths" json,
	"mark_type" text,
	"type" "marker_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rescue_plan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" "rescue_plan_status" DEFAULT 'draft' NOT NULL,
	"priority" "rescue_plan_priority" DEFAULT 'medium' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rescue_plan_rescuer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"rescuer_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rescue_plan_vehicle" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rescue_plan_victim" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"victim_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rescuer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"phone" text NOT NULL,
	"secondary_phone" text,
	"email" text,
	"address" text,
	"role" "rescuer_role",
	"status" "rescuer_status" DEFAULT 'available',
	"experience_level" "rescuer_experience_level",
	"certifications" text[],
	"region" text,
	"avatar_url" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicle" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"image" text,
	"name" text,
	"note" text,
	"tags" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "victim" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fullname" text NOT NULL,
	"phone" text,
	"phone2" text,
	"email" text,
	"age" integer,
	"gender" "gender",
	"note" text,
	"facebook_url" text,
	"address" text,
	"conversations" text[],
	"location_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "victim_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE "victim_tag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"victim_id" uuid,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"icon" text,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "location" ADD CONSTRAINT "location_label_id_label_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."label"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rescue_plan_rescuer" ADD CONSTRAINT "rescue_plan_rescuer_plan_id_rescue_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."rescue_plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rescue_plan_rescuer" ADD CONSTRAINT "rescue_plan_rescuer_rescuer_id_rescuer_id_fk" FOREIGN KEY ("rescuer_id") REFERENCES "public"."rescuer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rescue_plan_vehicle" ADD CONSTRAINT "rescue_plan_vehicle_plan_id_rescue_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."rescue_plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rescue_plan_vehicle" ADD CONSTRAINT "rescue_plan_vehicle_vehicle_id_vehicle_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicle"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rescue_plan_victim" ADD CONSTRAINT "rescue_plan_victim_plan_id_rescue_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."rescue_plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rescue_plan_victim" ADD CONSTRAINT "rescue_plan_victim_victim_id_victim_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."victim"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "victim" ADD CONSTRAINT "victim_location_id_location_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."location"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "victim_tag" ADD CONSTRAINT "victim_tag_victim_id_victim_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."victim"("id") ON DELETE cascade ON UPDATE no action;
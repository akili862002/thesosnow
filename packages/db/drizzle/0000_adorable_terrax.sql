CREATE TYPE "public"."location_type" AS ENUM('victim', 'helper');--> statement-breakpoint
CREATE TYPE "public"."marker_type" AS ENUM('mark', 'area');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female', 'other');--> statement-breakpoint
CREATE TABLE "location" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note" text,
	"type" "location_type" NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL,
	"address" text,
	"victim_id" uuid,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "marker" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL,
	"note" text,
	"color" text,
	"fill" text,
	"stroke" text,
	"paths" json,
	"mark_type" text,
	"type" "marker_type" NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "victim" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fullname" text NOT NULL,
	"phone" text NOT NULL,
	"phone2" text,
	"email" text,
	"age" integer,
	"gender" "gender",
	"note" text,
	"facebook_url" text,
	"address" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "location" ADD CONSTRAINT "location_victim_id_victim_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."victim"("id") ON DELETE no action ON UPDATE no action;
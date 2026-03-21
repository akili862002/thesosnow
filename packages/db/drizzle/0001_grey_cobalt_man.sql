ALTER TABLE "victim" ALTER COLUMN "phone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "victim" ADD CONSTRAINT "victim_phone_unique" UNIQUE("phone");
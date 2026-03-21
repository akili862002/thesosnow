CREATE TYPE "public"."rescuer_role" AS ENUM('medic', 'diver', 'firefighter', 'mountain_rescue', 'logistics', 'coordinator');
CREATE TYPE "public"."rescuer_status" AS ENUM('available', 'on_mission', 'off_duty', 'injured');
CREATE TYPE "public"."rescuer_experience_level" AS ENUM('junior', 'intermediate', 'senior', 'lead');

ALTER TABLE "rescuer" DROP COLUMN IF EXISTS "tags";
ALTER TABLE "rescuer" ADD COLUMN "role" "rescuer_role";
ALTER TABLE "rescuer" ADD COLUMN "status" "rescuer_status" DEFAULT 'available';
ALTER TABLE "rescuer" ADD COLUMN "experience_level" "rescuer_experience_level";
ALTER TABLE "rescuer" ADD COLUMN "certifications" text[];

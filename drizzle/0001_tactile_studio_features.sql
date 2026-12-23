DO $$ BEGIN
  CREATE TYPE "public"."card_priority" AS ENUM('none', 'low', 'medium', 'high', 'urgent');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "board" ADD COLUMN IF NOT EXISTS "background_color" varchar(32);
--> statement-breakpoint
ALTER TABLE "list" ADD COLUMN IF NOT EXISTS "wip_limit" integer;
--> statement-breakpoint
ALTER TABLE "card" ADD COLUMN IF NOT EXISTS "priority" "card_priority" DEFAULT 'none' NOT NULL;

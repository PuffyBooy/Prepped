ALTER TABLE "stoff_bau" ADD COLUMN "chat" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD COLUMN "vorschlag" jsonb;
ALTER TABLE "user" ADD COLUMN "hinweise_gesehen" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "neuigkeiten_gesehen_am" timestamp with time zone;--> statement-breakpoint
-- Wer schon einen Account hat, kennt die Seiten: keine Kurz-Touren (nur neue Accounts bekommen sie)
UPDATE "user" SET "hinweise_gesehen" = '["*"]'::jsonb;

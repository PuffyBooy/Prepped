ALTER TABLE "user" ADD COLUMN "tour_gesehen_am" timestamp with time zone;--> statement-breakpoint
-- Wer schon einen Account hat, kennt die Seite: keine Einführungs-Tour (nur neue Accounts bekommen sie)
UPDATE "user" SET "tour_gesehen_am" = now();

-- Pflicht-2FA für große Admin-Aktionen: frische Bestätigung pro Sitzung (lib/grosse-aktion.ts)
ALTER TABLE "session" ADD COLUMN "bestaetigt_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "bestaetigung_challenge" text;
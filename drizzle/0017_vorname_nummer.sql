-- Nutzer-Nummer: fortlaufend ab 1001, wird nie neu vergeben
CREATE SEQUENCE IF NOT EXISTS "user_nummer_seq" START WITH 1001;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "vorname" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "nachname" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "nummer" integer DEFAULT nextval('user_nummer_seq') NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_nummer_unique" UNIQUE("nummer");
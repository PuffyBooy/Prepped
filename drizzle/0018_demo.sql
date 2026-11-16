CREATE TABLE "demo_welt" (
	"id" serial PRIMARY KEY NOT NULL,
	"lehrer_id" text NOT NULL,
	"schueler_id" text NOT NULL,
	"passwort" text NOT NULL,
	"bis" timestamp with time zone NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "demo_welt" integer;--> statement-breakpoint
ALTER TABLE "kurs" ADD COLUMN "demo_welt" integer;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "demo_welt" integer;
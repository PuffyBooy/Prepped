CREATE TABLE "podcast" (
	"id" serial PRIMARY KEY NOT NULL,
	"thema_id" text NOT NULL,
	"titel" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'wartet' NOT NULL,
	"fehler" text,
	"skript" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"datei" text,
	"dauer_sek" integer,
	"stoff_hash" text,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "podcast" ADD CONSTRAINT "podcast_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "podcast_thema_idx" ON "podcast" USING btree ("thema_id");
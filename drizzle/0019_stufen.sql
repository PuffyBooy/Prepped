CREATE TABLE "stoff_vorschlag" (
	"id" serial PRIMARY KEY NOT NULL,
	"thema_id" text NOT NULL,
	"seite_id" integer,
	"von_id" text,
	"text" text DEFAULT '' NOT NULL,
	"bloecke" jsonb,
	"status" text DEFAULT 'offen' NOT NULL,
	"antwort" text DEFAULT '' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"erledigt_am" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "stufe" integer;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "stufe" integer;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "wofuer" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "stoff_vorschlag" ADD CONSTRAINT "stoff_vorschlag_seite_id_stoff_seite_id_fk" FOREIGN KEY ("seite_id") REFERENCES "public"."stoff_seite"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stoff_vorschlag" ADD CONSTRAINT "stoff_vorschlag_von_id_user_id_fk" FOREIGN KEY ("von_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stoff_vorschlag_status_idx" ON "stoff_vorschlag" USING btree ("status");--> statement-breakpoint
-- Stufe bestehender Klassen aus dem Namen erkennen (8a → 8, "10 B" → 10)
UPDATE "klasse" SET "stufe" = substring("name" from '^[[:space:]]*([0-9]{1,2})')::int WHERE "name" ~ '^[[:space:]]*[0-9]{1,2}([^0-9]|$)' AND substring("name" from '^[[:space:]]*([0-9]{1,2})')::int BETWEEN 1 AND 13;

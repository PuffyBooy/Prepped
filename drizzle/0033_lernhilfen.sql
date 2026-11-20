CREATE TABLE "schreibversuch" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"quelle" text NOT NULL,
	"seite_id" integer,
	"block_id" text NOT NULL,
	"text" text NOT NULL,
	"ergebnis" jsonb NOT NULL,
	"punkte" integer DEFAULT 0 NOT NULL,
	"max_punkte" integer DEFAULT 0 NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD COLUMN "fehlerart" text;--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD COLUMN "tipps" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "uebungsset" ADD COLUMN "fokus" text;--> statement-breakpoint
ALTER TABLE "schreibversuch" ADD CONSTRAINT "schreibversuch_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "schreibversuch_user_idx" ON "schreibversuch" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "schreibversuch_seite_idx" ON "schreibversuch" USING btree ("seite_id","erstellt_am");--> statement-breakpoint
-- Schreibtexte: nur die Person selbst und der Admin (die Lehrkraft der Lernseite liest über die App, lib/schreiben.ts)
ALTER TABLE schreibversuch ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON schreibversuch FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());

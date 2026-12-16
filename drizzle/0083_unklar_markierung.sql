-- „Unklar?“ markieren (Schalter unklar_markieren, lib/unklar.ts): welche Bausteine einer Lernseite eine Person als unklar
-- markiert hat (einmal pro Person/Seite/Baustein, kein Text). Row Level Security: nur die Person selbst; Zählen und
-- „Erledigt“ für Bearbeiter:innen laufen nach der Rechteprüfung mit alsSystem().
-- Nummer 0083 (Sammel-PR #170: 0079–0082 sind vergeben); „when“ im Journal liegt über allen anderen.
CREATE TABLE "unklar_markierung" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"seite_id" integer NOT NULL,
	"block_id" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "unklar_markierung" ADD CONSTRAINT "unklar_markierung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unklar_markierung" ADD CONSTRAINT "unklar_markierung_seite_id_stoff_seite_id_fk" FOREIGN KEY ("seite_id") REFERENCES "public"."stoff_seite"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "unklar_markierung_eindeutig" ON "unklar_markierung" USING btree ("user_id","seite_id","block_id");--> statement-breakpoint
CREATE INDEX "unklar_markierung_seite_idx" ON "unklar_markierung" USING btree ("seite_id","block_id");--> statement-breakpoint
ALTER TABLE unklar_markierung ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON unklar_markierung FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());

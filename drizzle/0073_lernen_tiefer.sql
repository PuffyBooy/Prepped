-- Lernen interaktiver und tiefer: Fehler-Training (Wiederholung im fehlerheft), „Erklär's mir zurück“ (erklaer_versuch),
-- Wissenslandkarte (thema_voraussetzung), Probe-Matura (probeschularbeit.art, matura_fach).
CREATE TABLE "erklaer_versuch" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"thema_id" text NOT NULL,
	"fach" text NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"abdeckung" integer DEFAULT 0 NOT NULL,
	"ergebnis" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "thema_voraussetzung" (
	"thema_id" text NOT NULL,
	"braucht_id" text NOT NULL,
	"herkunft" text DEFAULT 'hand' NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "thema_voraussetzung_thema_id_braucht_id_pk" PRIMARY KEY("thema_id","braucht_id")
);
--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD COLUMN "stufe" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD COLUMN "faellig_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD COLUMN "richtig_serie" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD COLUMN "geuebt_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "probeschularbeit" ADD COLUMN "art" text DEFAULT 'schularbeit' NOT NULL;--> statement-breakpoint
ALTER TABLE "probeschularbeit" ADD COLUMN "matura_fach" text;--> statement-breakpoint
ALTER TABLE "erklaer_versuch" ADD CONSTRAINT "erklaer_versuch_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thema_voraussetzung" ADD CONSTRAINT "thema_voraussetzung_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "erklaer_versuch_user_idx" ON "erklaer_versuch" USING btree ("user_id","thema_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "thema_voraussetzung_braucht_idx" ON "thema_voraussetzung" USING btree ("braucht_id");--> statement-breakpoint
ALTER TABLE erklaer_versuch ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON erklaer_versuch FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());

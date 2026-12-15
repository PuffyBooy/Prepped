CREATE TABLE "lernraum" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"ersteller_id" text NOT NULL,
	"thema_id" text NOT NULL,
	"fach" text NOT NULL,
	"modus" text NOT NULL,
	"status" text DEFAULT 'warten' NOT NULL,
	"inhalt" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"zustand" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"gueltig_bis" timestamp with time zone NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lernraum_antwort" (
	"id" serial PRIMARY KEY NOT NULL,
	"raum_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"schritt" text NOT NULL,
	"antwort" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"richtig" boolean,
	"punkte" integer DEFAULT 0 NOT NULL,
	"zeit_ms" integer DEFAULT 0 NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lernraum_ergebnis" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"thema_id" text NOT NULL,
	"modus" text NOT NULL,
	"niveau" integer NOT NULL,
	"richtig" integer DEFAULT 0 NOT NULL,
	"gesamt" integer DEFAULT 0 NOT NULL,
	"punkte" integer DEFAULT 0 NOT NULL,
	"gewonnen" boolean DEFAULT false NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lernraum_mitglied" (
	"id" serial PRIMARY KEY NOT NULL,
	"raum_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"vorname" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'klopft' NOT NULL,
	"niveau" integer DEFAULT 2 NOT NULL,
	"punkte" integer DEFAULT 0 NOT NULL,
	"siege" integer DEFAULT 0 NOT NULL,
	"ki" boolean DEFAULT false NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lernraum" ADD CONSTRAINT "lernraum_ersteller_id_user_id_fk" FOREIGN KEY ("ersteller_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lernraum_antwort" ADD CONSTRAINT "lernraum_antwort_raum_id_lernraum_id_fk" FOREIGN KEY ("raum_id") REFERENCES "public"."lernraum"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lernraum_antwort" ADD CONSTRAINT "lernraum_antwort_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lernraum_ergebnis" ADD CONSTRAINT "lernraum_ergebnis_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lernraum_mitglied" ADD CONSTRAINT "lernraum_mitglied_raum_id_lernraum_id_fk" FOREIGN KEY ("raum_id") REFERENCES "public"."lernraum"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lernraum_mitglied" ADD CONSTRAINT "lernraum_mitglied_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lernraum_code_idx" ON "lernraum" USING btree ("code");--> statement-breakpoint
CREATE INDEX "lernraum_gueltig_idx" ON "lernraum" USING btree ("gueltig_bis");--> statement-breakpoint
CREATE UNIQUE INDEX "lernraum_antwort_eindeutig_idx" ON "lernraum_antwort" USING btree ("raum_id","user_id","schritt");--> statement-breakpoint
CREATE INDEX "lernraum_ergebnis_user_idx" ON "lernraum_ergebnis" USING btree ("user_id","thema_id","erstellt_am");--> statement-breakpoint
CREATE UNIQUE INDEX "lernraum_mitglied_eindeutig_idx" ON "lernraum_mitglied" USING btree ("raum_id","user_id");--> statement-breakpoint
CREATE INDEX "lernraum_mitglied_user_idx" ON "lernraum_mitglied" USING btree ("user_id");--> statement-breakpoint
-- „Gemeinsam lernen“ (lib/lernraum.ts): Row Level Security. Wer ist (wartend oder drin) im Raum? SECURITY DEFINER, damit die
-- Regel auf lernraum_mitglied sich nicht selbst abfragt (sonst Endlosschleife) – liest nur, ob die eigene Zeile existiert.
CREATE OR REPLACE FUNCTION prepped_im_raum(r integer) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM lernraum_mitglied m WHERE m.raum_id = r AND m.user_id = prepped_ich() AND m.status IN ('klopft', 'drin'))
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION prepped_raum_ersteller(r integer) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM lernraum l WHERE l.id = r AND l.ersteller_id = prepped_ich())
$$;--> statement-breakpoint
ALTER TABLE lernraum ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY im_raum ON lernraum FOR ALL TO prepped_nutzer
  USING (ersteller_id = prepped_ich() OR prepped_im_raum(id))
  WITH CHECK (ersteller_id = prepped_ich() OR prepped_im_raum(id));--> statement-breakpoint
ALTER TABLE lernraum_mitglied ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY im_raum ON lernraum_mitglied FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_raum_ersteller(raum_id) OR prepped_im_raum(raum_id))
  WITH CHECK (user_id = prepped_ich() OR prepped_raum_ersteller(raum_id) OR prepped_im_raum(raum_id));--> statement-breakpoint
ALTER TABLE lernraum_antwort ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON lernraum_antwort FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());--> statement-breakpoint
ALTER TABLE lernraum_ergebnis ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON lernraum_ergebnis FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());

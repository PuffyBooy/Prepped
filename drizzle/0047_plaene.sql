-- Etappe 3 (Pläne, Einlösecodes, Startphase, KI-Kostenbremse; lib/plaene.ts). Nur ergänzend: die alte Version läuft weiter.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "einloesung"; DROP TABLE "einloese_code"; DROP TABLE "plan_zuweisung"; DROP TABLE "ki_budget"; DROP TABLE "plan";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "einloese_code" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"plan_id" integer NOT NULL,
	"laufzeit_tage" integer DEFAULT 30 NOT NULL,
	"max_einloesungen" integer DEFAULT 1 NOT NULL,
	"eingeloest" integer DEFAULT 0 NOT NULL,
	"gueltig_bis" date,
	"notiz" text DEFAULT '' NOT NULL,
	"aktiv" boolean DEFAULT true NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "einloese_code_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "einloesung" (
	"code_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "einloesung_code_id_user_id_pk" PRIMARY KEY("code_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "ki_budget" (
	"ziel_art" text NOT NULL,
	"ziel_id" text DEFAULT '' NOT NULL,
	"monat" text NOT NULL,
	"gewarnt_80" boolean DEFAULT false NOT NULL,
	"gedrosselt" boolean DEFAULT false NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ki_budget_ziel_art_ziel_id_monat_pk" PRIMARY KEY("ziel_art","ziel_id","monat")
);
--> statement-breakpoint
CREATE TABLE "plan" (
	"id" serial PRIMARY KEY NOT NULL,
	"schluessel" text NOT NULL,
	"name" text NOT NULL,
	"beschreibung" text DEFAULT '' NOT NULL,
	"art" text DEFAULT 'person' NOT NULL,
	"rang" integer DEFAULT 0 NOT NULL,
	"flags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"limits" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"modelle" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"aktiv" boolean DEFAULT true NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_schluessel_unique" UNIQUE("schluessel")
);
--> statement-breakpoint
CREATE TABLE "plan_zuweisung" (
	"id" serial PRIMARY KEY NOT NULL,
	"plan_id" integer NOT NULL,
	"ziel_art" text NOT NULL,
	"ziel_id" text NOT NULL,
	"von" timestamp with time zone DEFAULT now() NOT NULL,
	"bis" timestamp with time zone,
	"grund" text DEFAULT 'manuell' NOT NULL,
	"notiz" text DEFAULT '' NOT NULL,
	"code_id" integer,
	"extern_id" text,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "einloese_code" ADD CONSTRAINT "einloese_code_plan_id_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "einloese_code" ADD CONSTRAINT "einloese_code_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "einloesung" ADD CONSTRAINT "einloesung_code_id_einloese_code_id_fk" FOREIGN KEY ("code_id") REFERENCES "public"."einloese_code"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "einloesung" ADD CONSTRAINT "einloesung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_zuweisung" ADD CONSTRAINT "plan_zuweisung_plan_id_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_zuweisung" ADD CONSTRAINT "plan_zuweisung_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plan_zuweisung_ziel_idx" ON "plan_zuweisung" USING btree ("ziel_art","ziel_id");--> statement-breakpoint
-- Die drei Grund-Pläne (Vorgaben; im Admin unter Pläne änderbar)
INSERT INTO "plan" ("schluessel", "name", "beschreibung", "art", "rang", "flags", "limits") VALUES
  ('gratis', 'Gratis', 'Für alle, ohne Kosten.', 'person', 0,
    '{"tutor_foto": false, "tutor_muendlich": false, "ki_uebungen": false, "probetest": false, "matura": false, "podcast": false, "stapel_mehr_seiten": false, "stapel_nochmal": false}',
    '{"tutor_fragen_tag": 10, "stapel_pro_monat": 3, "stapel_max_dateien": 10}'),
  ('plus', 'Plus', 'Mehr Tutor, eigene Übungen, Probetests, Matura-Training und Podcasts.', 'person', 10,
    '{"tutor_foto": true, "tutor_muendlich": true, "ki_uebungen": true, "probetest": true, "matura": true, "podcast": true, "stapel_mehr_seiten": true, "stapel_nochmal": true}',
    '{"tutor_fragen_tag": 50, "stapel_pro_monat": 20, "stapel_max_dateien": 50}'),
  ('schule', 'Schul-Plan', 'Plus für alle an der Schule, mit gemeinsamem KI-Budget.', 'schule', 20,
    '{"tutor_foto": true, "tutor_muendlich": true, "ki_uebungen": true, "probetest": true, "matura": true, "podcast": true, "stapel_mehr_seiten": true, "stapel_nochmal": true}',
    '{"tutor_fragen_tag": 50, "stapel_pro_monat": 50, "stapel_max_dateien": 100}')
ON CONFLICT ("schluessel") DO NOTHING;

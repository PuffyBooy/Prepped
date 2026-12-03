-- Etappe 14: Probeschularbeit (mit Notenschlüssel), Notenrechner „Was brauche ich für den Zweier?“, Dranbleiben
-- (Tagesziel, Serie, Lernplan rückwärts) und das Fach im Fehlerheft (für alle Fächer filtern). Neue Tabellen nur mit RLS
-- (nur die eigenen Zeilen, wie drizzle/0026_uebungen.sql).
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "probeschularbeit"; DROP TABLE "notenrechner"; DROP TABLE "lern_tag"; DROP TABLE "dranbleiben";
--   ALTER TABLE "fehlerheft" DROP COLUMN "fach"; ALTER TABLE "pruefung" DROP COLUMN "notenschluessel";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "dranbleiben" (
	"user_id" text PRIMARY KEY NOT NULL,
	"ziel_art" text DEFAULT 'minuten' NOT NULL,
	"ziel_menge" integer DEFAULT 10 NOT NULL,
	"lernplaene" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lern_tag" (
	"user_id" text NOT NULL,
	"tag" date NOT NULL,
	"aufgaben" integer DEFAULT 0 NOT NULL,
	"sekunden" integer DEFAULT 0 NOT NULL,
	"erreicht" boolean DEFAULT false NOT NULL,
	"letzte_aktivitaet" timestamp with time zone,
	CONSTRAINT "lern_tag_user_id_tag_pk" PRIMARY KEY("user_id","tag")
);
--> statement-breakpoint
CREATE TABLE "notenrechner" (
	"user_id" text NOT NULL,
	"fach" text NOT NULL,
	"eintraege" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"gewichte" jsonb,
	"ziel" integer DEFAULT 2 NOT NULL,
	"schluessel" jsonb,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notenrechner_user_id_fach_pk" PRIMARY KEY("user_id","fach")
);
--> statement-breakpoint
CREATE TABLE "probeschularbeit" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"set_id" integer NOT NULL,
	"fach" text NOT NULL,
	"minuten" integer NOT NULL,
	"pruefung_ref" text,
	"schluessel" jsonb NOT NULL,
	"aufgaben" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"max_punkte" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'offen' NOT NULL,
	"gestartet_am" timestamp with time zone,
	"abgegeben_am" timestamp with time zone,
	"punkte" integer,
	"note" integer,
	"dauer_sek" integer,
	"ergebnis" jsonb,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD COLUMN "fach" text;--> statement-breakpoint
ALTER TABLE "pruefung" ADD COLUMN "notenschluessel" jsonb;--> statement-breakpoint
ALTER TABLE "dranbleiben" ADD CONSTRAINT "dranbleiben_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lern_tag" ADD CONSTRAINT "lern_tag_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notenrechner" ADD CONSTRAINT "notenrechner_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "probeschularbeit" ADD CONSTRAINT "probeschularbeit_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "probeschularbeit" ADD CONSTRAINT "probeschularbeit_set_id_uebungsset_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."uebungsset"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "probeschularbeit_user_idx" ON "probeschularbeit" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE UNIQUE INDEX "probeschularbeit_set_idx" ON "probeschularbeit" USING btree ("set_id");;--> statement-breakpoint
-- Fach für die vorhandenen Einträge im Fehlerheft: aus dem Thema („fach/thema“)
UPDATE "fehlerheft" SET "fach" = nullif(split_part(coalesce("thema_id", ''), '/', 1), '') WHERE "fach" IS NULL;--> statement-breakpoint
-- Row-Level-Security (wie drizzle/0026_uebungen.sql): nur die eigenen Zeilen
ALTER TABLE probeschularbeit ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON probeschularbeit FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());--> statement-breakpoint
ALTER TABLE notenrechner ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON notenrechner FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());--> statement-breakpoint
ALTER TABLE lern_tag ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON lern_tag FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());--> statement-breakpoint
ALTER TABLE dranbleiben ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON dranbleiben FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());

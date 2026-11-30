-- Etappe 1 (docs/plan-mega.md 4.1/4.2): Tabelle „schule“, schule_id an Klasse/Kurs/Person (null = ohne Schule),
-- Gruppen als klasse.art = 'gruppe' (Besitzer, Rechte, Verknüpfung mit einer offiziellen Klasse) und klasse_id an
-- Wünschen, Fragen für den Lehrer und Mitschriften (null = wie früher). Nur ergänzend: die alte Version läuft damit weiter.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP POLICY IF EXISTS gruppe_liest ON mitschrift;
--   ALTER TABLE "wunsch" DROP COLUMN "klasse_id";
--   ALTER TABLE "lehrer_frage" DROP COLUMN "klasse_id";
--   ALTER TABLE "mitschrift" DROP COLUMN "klasse_id";
--   ALTER TABLE "user" DROP COLUMN "haupt_schule_id";
--   ALTER TABLE "kurs" DROP COLUMN "schule_id";
--   DELETE FROM "pruefung" p WHERE EXISTS (SELECT 1 FROM "pruefung_klasse" pk JOIN "klasse" k ON k.id = pk.klasse_id WHERE pk.pruefung_id = p.id AND k.art = 'gruppe');
--   DELETE FROM "klasse" WHERE "art" = 'gruppe';
--   ALTER TABLE "klasse" DROP COLUMN "verknuepft_mit_klasse_id", DROP COLUMN "rechte", DROP COLUMN "besitzer_id",
--     DROP COLUMN "schule_id", DROP COLUMN "art";
--   DROP TABLE "schule";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "schule" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"ort" text DEFAULT '' NOT NULL,
	"plz" text DEFAULT '' NOT NULL,
	"bundesland" text DEFAULT '' NOT NULL,
	"skz" text,
	"schultyp" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'inoffiziell' NOT NULL,
	"offiziell" boolean DEFAULT false NOT NULL,
	"subdomain" text,
	"logo" text,
	"mail_domains" text[] DEFAULT '{}'::text[] NOT NULL,
	"verzeichnis_stand" date,
	"einstellungen" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schule_slug_unique" UNIQUE("slug"),
	CONSTRAINT "schule_skz_unique" UNIQUE("skz"),
	CONSTRAINT "schule_subdomain_unique" UNIQUE("subdomain")
);
--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "art" text DEFAULT 'klasse' NOT NULL;--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "schule_id" integer;--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "besitzer_id" text;--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "rechte" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "verknuepft_mit_klasse_id" integer;--> statement-breakpoint
ALTER TABLE "kurs" ADD COLUMN "schule_id" integer;--> statement-breakpoint
ALTER TABLE "lehrer_frage" ADD COLUMN "klasse_id" integer;--> statement-breakpoint
ALTER TABLE "mitschrift" ADD COLUMN "klasse_id" integer;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "haupt_schule_id" integer;--> statement-breakpoint
ALTER TABLE "wunsch" ADD COLUMN "klasse_id" integer;--> statement-breakpoint
ALTER TABLE "klasse" ADD CONSTRAINT "klasse_schule_id_schule_id_fk" FOREIGN KEY ("schule_id") REFERENCES "public"."schule"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "klasse" ADD CONSTRAINT "klasse_besitzer_id_user_id_fk" FOREIGN KEY ("besitzer_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "klasse" ADD CONSTRAINT "klasse_verknuepft_mit_klasse_id_klasse_id_fk" FOREIGN KEY ("verknuepft_mit_klasse_id") REFERENCES "public"."klasse"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs" ADD CONSTRAINT "kurs_schule_id_schule_id_fk" FOREIGN KEY ("schule_id") REFERENCES "public"."schule"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lehrer_frage" ADD CONSTRAINT "lehrer_frage_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mitschrift" ADD CONSTRAINT "mitschrift_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_haupt_schule_id_schule_id_fk" FOREIGN KEY ("haupt_schule_id") REFERENCES "public"."schule"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wunsch" ADD CONSTRAINT "wunsch_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "klasse_art_idx" ON "klasse" USING btree ("art");--> statement-breakpoint
CREATE INDEX "klasse_schule_idx" ON "klasse" USING btree ("schule_id");--> statement-breakpoint
CREATE INDEX "lehrer_frage_klasse_idx" ON "lehrer_frage" USING btree ("klasse_id");--> statement-breakpoint
CREATE INDEX "mitschrift_klasse_idx" ON "mitschrift" USING btree ("klasse_id");--> statement-breakpoint
CREATE INDEX "wunsch_klasse_idx" ON "wunsch" USING btree ("klasse_id");--> statement-breakpoint
-- In einer Gruppe geteilte Mitschriften: die Mitglieder dürfen sie sehen und laden (RLS wie in 0023_rls_persoenlich.sql)
CREATE POLICY gruppe_liest ON mitschrift FOR SELECT TO prepped_nutzer
  USING (klasse_id IS NOT NULL AND EXISTS (SELECT 1 FROM klassen_mitglied m WHERE m.klasse_id = mitschrift.klasse_id AND m.user_id = prepped_ich()));

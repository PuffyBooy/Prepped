-- Etappe 2 (docs/plan-mega.md „Etappe 2 – Schulen & Schulverzeichnis“): Schul-Mitgliedschaften (eine Person kann an
-- mehreren Schulen sein), Protokoll der Verzeichnis-Importe, Schul-Code, Akzentfarbe, Adresse und „aufgelassen“.
-- Nur ergänzend: die alte Version läuft damit weiter.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP FUNCTION IF EXISTS prepped_schul_admin(integer); DROP TABLE "schul_mitglied"; DROP TABLE "schulverzeichnis_import";
--   ALTER TABLE "schule" DROP COLUMN "akzentfarbe", DROP COLUMN "strasse", DROP COLUMN "webseite", DROP COLUMN "schulart",
--     DROP COLUMN "aufgelassen_am", DROP COLUMN "code";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "schul_mitglied" (
	"schule_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"rolle" text DEFAULT 'schueler' NOT NULL,
	"bestaetigt_durch" text,
	"bestaetigt_am" timestamp with time zone,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schul_mitglied_schule_id_user_id_pk" PRIMARY KEY("schule_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "schulverzeichnis_import" (
	"id" serial PRIMARY KEY NOT NULL,
	"quelle" text NOT NULL,
	"stand" date,
	"am" timestamp with time zone DEFAULT now() NOT NULL,
	"neu" integer DEFAULT 0 NOT NULL,
	"geaendert" integer DEFAULT 0 NOT NULL,
	"aufgelassen" integer DEFAULT 0 NOT NULL,
	"unveraendert" integer DEFAULT 0 NOT NULL,
	"hinweis" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "schule" ADD COLUMN "akzentfarbe" text;--> statement-breakpoint
ALTER TABLE "schule" ADD COLUMN "strasse" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "schule" ADD COLUMN "webseite" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "schule" ADD COLUMN "schulart" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "schule" ADD COLUMN "aufgelassen_am" date;--> statement-breakpoint
ALTER TABLE "schule" ADD COLUMN "code" text;--> statement-breakpoint
ALTER TABLE "schul_mitglied" ADD CONSTRAINT "schul_mitglied_schule_id_schule_id_fk" FOREIGN KEY ("schule_id") REFERENCES "public"."schule"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schul_mitglied" ADD CONSTRAINT "schul_mitglied_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "schul_mitglied_user_idx" ON "schul_mitglied" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "schule" ADD CONSTRAINT "schule_code_unique" UNIQUE("code");--> statement-breakpoint
-- Wer schon eine Hauptschule hat, ist dort Mitglied (unbestätigt; Lehrkräfte als Lehrkraft)
INSERT INTO "schul_mitglied" ("schule_id", "user_id", "rolle")
  SELECT u."haupt_schule_id", u."id", CASE WHEN u."role" = 'lehrkraft' THEN 'lehrkraft' ELSE 'schueler' END
  FROM "user" u WHERE u."haupt_schule_id" IS NOT NULL
  ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- RLS (lib/db/rls.ts): Schul-Mitgliedschaften. Sehen: die Person selbst, Schul-Admins DIESER Schule, der Admin.
-- Ändern: Schul-Admins dieser Schule und der Admin; die Person selbst nur die eigene Zeile und nie als Schul-Admin
-- (niemand macht sich selbst zum Schul-Admin). Eine Schule sieht so nie die Mitglieder einer anderen.
CREATE OR REPLACE FUNCTION prepped_schul_admin(s integer) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT prepped_ich() IS NOT NULL AND EXISTS (
    SELECT 1 FROM schul_mitglied m WHERE m.schule_id = s AND m.user_id = prepped_ich() AND m.rolle = 'schul_admin')
$$;--> statement-breakpoint
ALTER TABLE schul_mitglied ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY lesen ON schul_mitglied FOR SELECT TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_schul_admin(schule_id));--> statement-breakpoint
CREATE POLICY anlegen ON schul_mitglied FOR INSERT TO prepped_nutzer
  WITH CHECK (prepped_ist_admin() OR prepped_schul_admin(schule_id) OR (user_id = prepped_ich() AND rolle <> 'schul_admin'));--> statement-breakpoint
CREATE POLICY aendern ON schul_mitglied FOR UPDATE TO prepped_nutzer
  USING (prepped_ist_admin() OR prepped_schul_admin(schule_id) OR user_id = prepped_ich())
  WITH CHECK (prepped_ist_admin() OR prepped_schul_admin(schule_id) OR (user_id = prepped_ich() AND rolle <> 'schul_admin'));--> statement-breakpoint
CREATE POLICY loeschen ON schul_mitglied FOR DELETE TO prepped_nutzer
  USING (prepped_ist_admin() OR prepped_schul_admin(schule_id) OR user_id = prepped_ich());

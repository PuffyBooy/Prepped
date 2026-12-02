-- Etappe 8: Konten und Links. Kurz-IDs (P-/G-/S-/T-/L-), Benutzernamen gegen Verwechsler, Avatar, Gruppen-Anfragen.
-- Kurz-ID: 6 Zeichen aus 31 (ohne 0 O 1 I L) → rund 887 Mio. pro Tabelle. Die Datenbank vergibt sie selbst (Standardwert).
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "gruppen_anfrage"; DROP TABLE "benutzername_verlauf";
--   ALTER TABLE "user" DROP COLUMN "kurz_id", DROP COLUMN "benutzername_schluessel", DROP COLUMN "benutzername_geaendert_am", DROP COLUMN "avatar";
--   ALTER TABLE "klasse" DROP COLUMN "kurz_id"; ALTER TABLE "schule" DROP COLUMN "kurz_id";
--   ALTER TABLE "stoff_thema" DROP COLUMN "kurz_id"; ALTER TABLE "stoff_seite" DROP COLUMN "kurz_id";
--   DROP FUNCTION prepped_kurz_id(integer);
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE OR REPLACE FUNCTION prepped_kurz_id(laenge integer DEFAULT 6) RETURNS text
  LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  zeichen constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  ergebnis text := '';
BEGIN
  FOR i IN 1..laenge LOOP
    ergebnis := ergebnis || substr(zeichen, 1 + floor(random() * 31)::integer, 1);
  END LOOP;
  RETURN ergebnis;
END $$;--> statement-breakpoint
CREATE TABLE "benutzername_verlauf" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"schluessel" text NOT NULL,
	"reserviert_bis" timestamp with time zone NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gruppen_anfrage" (
	"id" serial PRIMARY KEY NOT NULL,
	"klasse_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"von_id" text,
	"status" text DEFAULT 'offen' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"beantwortet_am" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "kurz_id" text DEFAULT prepped_kurz_id() NOT NULL;--> statement-breakpoint
ALTER TABLE "schule" ADD COLUMN "kurz_id" text DEFAULT prepped_kurz_id() NOT NULL;--> statement-breakpoint
ALTER TABLE "stoff_seite" ADD COLUMN "kurz_id" text DEFAULT prepped_kurz_id() NOT NULL;--> statement-breakpoint
ALTER TABLE "stoff_thema" ADD COLUMN "kurz_id" text DEFAULT prepped_kurz_id() NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "kurz_id" text DEFAULT prepped_kurz_id() NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "benutzername_schluessel" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "benutzername_geaendert_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "avatar" jsonb;--> statement-breakpoint
ALTER TABLE "benutzername_verlauf" ADD CONSTRAINT "benutzername_verlauf_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gruppen_anfrage" ADD CONSTRAINT "gruppen_anfrage_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gruppen_anfrage" ADD CONSTRAINT "gruppen_anfrage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gruppen_anfrage" ADD CONSTRAINT "gruppen_anfrage_von_id_user_id_fk" FOREIGN KEY ("von_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "benutzername_verlauf_schluessel_idx" ON "benutzername_verlauf" USING btree ("schluessel");--> statement-breakpoint
CREATE INDEX "benutzername_verlauf_user_idx" ON "benutzername_verlauf" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gruppen_anfrage_offen_idx" ON "gruppen_anfrage" USING btree ("klasse_id","user_id") WHERE status = 'offen';--> statement-breakpoint
CREATE INDEX "gruppen_anfrage_user_idx" ON "gruppen_anfrage" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "klasse" ADD CONSTRAINT "klasse_kurz_id_unique" UNIQUE("kurz_id");--> statement-breakpoint
ALTER TABLE "schule" ADD CONSTRAINT "schule_kurz_id_unique" UNIQUE("kurz_id");--> statement-breakpoint
ALTER TABLE "stoff_seite" ADD CONSTRAINT "stoff_seite_kurz_id_unique" UNIQUE("kurz_id");--> statement-breakpoint
ALTER TABLE "stoff_thema" ADD CONSTRAINT "stoff_thema_kurz_id_unique" UNIQUE("kurz_id");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_kurz_id_unique" UNIQUE("kurz_id");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_benutzername_schluessel_unique" UNIQUE("benutzername_schluessel");--> statement-breakpoint
-- Benutzernamen-Schlüssel für alle bestehenden Konten; bei alten Doppelten (lena.maier und lena_maier) bekommt nur das ältere Konto den Schlüssel
UPDATE "user" u SET "benutzername_schluessel" = x.schluessel
FROM (
  SELECT id, regexp_replace(lower(username), '[._-]', '', 'g') AS schluessel,
         row_number() OVER (PARTITION BY regexp_replace(lower(username), '[._-]', '', 'g') ORDER BY created_at, id) AS nr
  FROM "user" WHERE username IS NOT NULL
) x
WHERE u.id = x.id AND x.nr = 1;

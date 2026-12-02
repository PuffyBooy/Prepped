-- Etappe 5 (Teilen mit Parallelgruppen + Weitergabe an den nächsten Jahrgang, Wer lernt was, Challenges,
-- persönliche Einladungslinks + Gruppen-Pass). Nur ergänzend: die alte Version läuft weiter.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "challenge_ergebnis"; DROP TABLE "challenge"; DROP TABLE "weitergabe";
--   ALTER TABLE "klasse" DROP COLUMN "vorgaenger_id";
--   ALTER TABLE "thema_info" DROP COLUMN "teilen", DROP COLUMN "geteilt_von", DROP COLUMN "geteilt_am", DROP COLUMN "herkunft_thema_id";
--   ALTER TABLE "user" DROP COLUMN "lernen_zeigen", DROP COLUMN "einlade_code", DROP COLUMN "eingeladen_von";
--   DELETE FROM "plan" WHERE "schluessel" = 'gruppen_pass';
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "challenge" (
	"id" serial PRIMARY KEY NOT NULL,
	"klasse_id" integer NOT NULL,
	"thema_id" text NOT NULL,
	"seite_id" integer,
	"titel" text DEFAULT '' NOT NULL,
	"bis" date NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "challenge_ergebnis" (
	"challenge_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"punkte" double precision DEFAULT 0 NOT NULL,
	"max_punkte" double precision DEFAULT 0 NOT NULL,
	"versuche" integer DEFAULT 1 NOT NULL,
	"erledigt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "challenge_ergebnis_challenge_id_user_id_pk" PRIMARY KEY("challenge_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "weitergabe" (
	"id" serial PRIMARY KEY NOT NULL,
	"von_klasse_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"gueltig_bis" timestamp with time zone NOT NULL,
	"eingeloest_klasse_id" integer,
	"eingeloest_von" text,
	"eingeloest_am" timestamp with time zone,
	CONSTRAINT "weitergabe_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "klasse" ADD COLUMN "vorgaenger_id" integer;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "teilen" text DEFAULT 'gruppe' NOT NULL;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "geteilt_von" text;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "geteilt_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "herkunft_thema_id" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "lernen_zeigen" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "einlade_code" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "eingeladen_von" text;--> statement-breakpoint
ALTER TABLE "challenge" ADD CONSTRAINT "challenge_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge" ADD CONSTRAINT "challenge_seite_id_stoff_seite_id_fk" FOREIGN KEY ("seite_id") REFERENCES "public"."stoff_seite"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge" ADD CONSTRAINT "challenge_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_ergebnis" ADD CONSTRAINT "challenge_ergebnis_challenge_id_challenge_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenge"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_ergebnis" ADD CONSTRAINT "challenge_ergebnis_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weitergabe" ADD CONSTRAINT "weitergabe_von_klasse_id_klasse_id_fk" FOREIGN KEY ("von_klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weitergabe" ADD CONSTRAINT "weitergabe_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weitergabe" ADD CONSTRAINT "weitergabe_eingeloest_klasse_id_klasse_id_fk" FOREIGN KEY ("eingeloest_klasse_id") REFERENCES "public"."klasse"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weitergabe" ADD CONSTRAINT "weitergabe_eingeloest_von_user_id_fk" FOREIGN KEY ("eingeloest_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "challenge_klasse_idx" ON "challenge" USING btree ("klasse_id","bis");--> statement-breakpoint
CREATE INDEX "weitergabe_klasse_idx" ON "weitergabe" USING btree ("von_klasse_id");--> statement-breakpoint
ALTER TABLE "klasse" ADD CONSTRAINT "klasse_vorgaenger_id_klasse_id_fk" FOREIGN KEY ("vorgaenger_id") REFERENCES "public"."klasse"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thema_info" ADD CONSTRAINT "thema_info_geteilt_von_user_id_fk" FOREIGN KEY ("geteilt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_eingeladen_von_user_id_fk" FOREIGN KEY ("eingeladen_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_einlade_code_unique" UNIQUE("einlade_code");--> statement-breakpoint
-- Gruppen-Pass: Plus-Funktionen für alle Mitglieder einer Gruppe ab X Mitgliedern (Vorgabe 10, im Admin änderbar)
INSERT INTO "plan" ("schluessel", "name", "beschreibung", "art", "rang", "flags", "limits") VALUES
  ('gruppen_pass', 'Gruppen-Pass', 'Plus für alle in einer Gruppe ab 10 Mitgliedern.', 'klasse', 15,
    '{"tutor_foto": true, "tutor_muendlich": true, "ki_uebungen": true, "probetest": true, "matura": true, "podcast": true, "stapel_mehr_seiten": true, "stapel_nochmal": true}',
    '{"tutor_fragen_tag": 50, "stapel_pro_monat": 20, "stapel_max_dateien": 50}')
ON CONFLICT ("schluessel") DO NOTHING;

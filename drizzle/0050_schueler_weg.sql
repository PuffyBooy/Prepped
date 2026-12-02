-- Etappe 4 (Schüler-Weg: Upload in Gruppen, Vorprüfung, Fehler melden, Eltern-Zustimmung unter 14). Nur ergänzend:
-- die alte Version läuft weiter.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "meldung"; ALTER TABLE "stoff_bau" DROP COLUMN "klasse_id"; ALTER TABLE "stoff_bau" DROP COLUMN "vorpruefung";
--   ALTER TABLE "thema_info" DROP COLUMN "klasse_id"; ALTER TABLE "thema_info" DROP COLUMN "ki";
--   ALTER TABLE "user" DROP COLUMN "mind14", DROP COLUMN "eltern_email", DROP COLUMN "eltern_token_hash", DROP COLUMN "eltern_token_bis", DROP COLUMN "eltern_angefragt_am", DROP COLUMN "eltern_ok_am";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "meldung" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"thema_id" text NOT NULL,
	"seite_id" integer,
	"klasse_id" integer,
	"stoff_bau_id" integer,
	"grund" text DEFAULT 'falsch' NOT NULL,
	"quelle" text DEFAULT 'person' NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"pfad" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'neu' NOT NULL,
	"antwort" text DEFAULT '' NOT NULL,
	"bearbeitet_am" timestamp with time zone,
	"bearbeitet_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD COLUMN "klasse_id" integer;--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD COLUMN "vorpruefung" jsonb;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "klasse_id" integer;--> statement-breakpoint
ALTER TABLE "thema_info" ADD COLUMN "ki" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "mind14" boolean;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "eltern_email" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "eltern_token_hash" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "eltern_token_bis" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "eltern_angefragt_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "eltern_ok_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "meldung" ADD CONSTRAINT "meldung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meldung" ADD CONSTRAINT "meldung_seite_id_stoff_seite_id_fk" FOREIGN KEY ("seite_id") REFERENCES "public"."stoff_seite"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meldung" ADD CONSTRAINT "meldung_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meldung" ADD CONSTRAINT "meldung_stoff_bau_id_stoff_bau_id_fk" FOREIGN KEY ("stoff_bau_id") REFERENCES "public"."stoff_bau"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meldung" ADD CONSTRAINT "meldung_bearbeitet_von_user_id_fk" FOREIGN KEY ("bearbeitet_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "meldung_status_idx" ON "meldung" USING btree ("status","erstellt_am");--> statement-breakpoint
CREATE INDEX "meldung_thema_idx" ON "meldung" USING btree ("thema_id");--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD CONSTRAINT "stoff_bau_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thema_info" ADD CONSTRAINT "thema_info_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE set null ON UPDATE no action;

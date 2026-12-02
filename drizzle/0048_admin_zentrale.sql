-- Etappe 3c (Admin-Zentrale: Feature-Schalter, Tester-Gruppe, Feedback, Protokoll nach Schule/Person). Nur ergänzend:
-- die alte Version läuft weiter.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "feedback"; DROP TABLE "funktion_schalter"; ALTER TABLE "user" DROP COLUMN "tester";
--   ALTER TABLE "protokoll" DROP COLUMN "schule_id"; ALTER TABLE "protokoll" DROP COLUMN "ziel_id"; DROP INDEX "protokoll_wer_idx"; DROP INDEX "material_erstellt_idx"; DROP INDEX "material_thema_muster_idx";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"text" text NOT NULL,
	"seite" text DEFAULT '' NOT NULL,
	"funktion" text DEFAULT '' NOT NULL,
	"geraet" text DEFAULT '' NOT NULL,
	"bild" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'neu' NOT NULL,
	"antwort" text DEFAULT '' NOT NULL,
	"beantwortet_am" timestamp with time zone,
	"beantwortet_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "funktion_schalter" (
	"schluessel" text PRIMARY KEY NOT NULL,
	"stufe" text DEFAULT 'aus' NOT NULL,
	"schule_id" integer,
	"geaendert_am" timestamp with time zone DEFAULT now() NOT NULL,
	"geaendert_von" text
);
--> statement-breakpoint
ALTER TABLE "protokoll" ADD COLUMN "schule_id" integer;--> statement-breakpoint
ALTER TABLE "protokoll" ADD COLUMN "ziel_id" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "tester" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_beantwortet_von_user_id_fk" FOREIGN KEY ("beantwortet_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funktion_schalter" ADD CONSTRAINT "funktion_schalter_schule_id_schule_id_fk" FOREIGN KEY ("schule_id") REFERENCES "public"."schule"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funktion_schalter" ADD CONSTRAINT "funktion_schalter_geaendert_von_user_id_fk" FOREIGN KEY ("geaendert_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_status_idx" ON "feedback" USING btree ("status","erstellt_am");--> statement-breakpoint
CREATE INDEX "feedback_funktion_idx" ON "feedback" USING btree ("funktion");--> statement-breakpoint
CREATE INDEX "material_erstellt_idx" ON "material" USING btree ("erstellt_am","id");--> statement-breakpoint
CREATE INDEX "material_thema_muster_idx" ON "material" USING btree ("thema_id" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "protokoll_schule_idx" ON "protokoll" USING btree ("schule_id","zeit");--> statement-breakpoint
CREATE INDEX "protokoll_ziel_idx" ON "protokoll" USING btree ("ziel_id","zeit");--> statement-breakpoint
CREATE INDEX "protokoll_wer_idx" ON "protokoll" USING btree ("wer_id","zeit");
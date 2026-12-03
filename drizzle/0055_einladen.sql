-- Etappe 9: Einladungs-Programm (lib/einladen-programm.ts). Bewertung jeder Einladung über den persönlichen Link
-- (echt dabei, Verdacht, Admin-Prüfung), erreichte Stufen der Leiter, Plus-Guthaben (einlösbar erst nach der Startphase)
-- und die Farbe des Profilrahmens. Google-/Apple-Login braucht keine neue Tabelle (account von Better Auth).
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "plus_guthaben"; DROP TABLE "einlade_belohnung"; DROP TABLE "einladung_wertung";
--   ALTER TABLE "user" DROP COLUMN "profil_rahmen";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "einlade_belohnung" (
	"user_id" text NOT NULL,
	"stufe" integer NOT NULL,
	"erreicht_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "einlade_belohnung_user_id_stufe_pk" PRIMARY KEY("user_id","stufe")
);
--> statement-breakpoint
CREATE TABLE "einladung_wertung" (
	"eingeladener_id" text PRIMARY KEY NOT NULL,
	"einlader_id" text NOT NULL,
	"status" text DEFAULT 'ok' NOT NULL,
	"verdacht" text,
	"echt_am" timestamp with time zone,
	"gezaehlt_monat" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"geprueft_von" text,
	"geprueft_am" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "plus_guthaben" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"tage" integer NOT NULL,
	"grund" text NOT NULL,
	"quelle" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"eingeloest_am" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "profil_rahmen" text;--> statement-breakpoint
ALTER TABLE "einlade_belohnung" ADD CONSTRAINT "einlade_belohnung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "einladung_wertung" ADD CONSTRAINT "einladung_wertung_eingeladener_id_user_id_fk" FOREIGN KEY ("eingeladener_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "einladung_wertung" ADD CONSTRAINT "einladung_wertung_einlader_id_user_id_fk" FOREIGN KEY ("einlader_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plus_guthaben" ADD CONSTRAINT "plus_guthaben_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "einladung_wertung_einlader_idx" ON "einladung_wertung" USING btree ("einlader_id");--> statement-breakpoint
CREATE UNIQUE INDEX "plus_guthaben_quelle_idx" ON "plus_guthaben" USING btree ("user_id","quelle");
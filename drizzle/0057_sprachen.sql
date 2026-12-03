-- Etappe 11: Sprachen (Schalter sprachen_trainer, lib/sprachen.ts, app/sprachen).
--   vokabel_liste: Vokabellisten pro Thema (eigene oder von der Lehrkraft geteilt), eingegeben/eingefügt oder von der KI
--   vokabel_stand: Lernstand pro Person, Wort und Richtung (Leitner-System mit 5 Fächern)
--   verb_tabelle:  Konjugationstabellen (Person × Zeit) pro Thema
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "vokabel_stand"; DROP TABLE "vokabel_liste"; DROP TABLE "verb_tabelle";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "verb_tabelle" (
	"id" serial PRIMARY KEY NOT NULL,
	"thema_id" text NOT NULL,
	"user_id" text NOT NULL,
	"geteilt" boolean DEFAULT false NOT NULL,
	"verb" text NOT NULL,
	"bedeutung" text DEFAULT '' NOT NULL,
	"personen" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"zeiten" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"quelle" text DEFAULT 'eingabe' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vokabel_liste" (
	"id" serial PRIMARY KEY NOT NULL,
	"thema_id" text NOT NULL,
	"user_id" text NOT NULL,
	"geteilt" boolean DEFAULT false NOT NULL,
	"titel" text NOT NULL,
	"quelle" text DEFAULT 'eingabe' NOT NULL,
	"artikel_optional" boolean DEFAULT true NOT NULL,
	"eintraege" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vokabel_stand" (
	"user_id" text NOT NULL,
	"liste_id" integer NOT NULL,
	"eintrag_id" text NOT NULL,
	"richtung" text NOT NULL,
	"fach" integer DEFAULT 1 NOT NULL,
	"faellig_am" timestamp with time zone DEFAULT now() NOT NULL,
	"richtig" integer DEFAULT 0 NOT NULL,
	"falsch" integer DEFAULT 0 NOT NULL,
	"geuebt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vokabel_stand_user_id_liste_id_eintrag_id_richtung_pk" PRIMARY KEY("user_id","liste_id","eintrag_id","richtung")
);
--> statement-breakpoint
ALTER TABLE "verb_tabelle" ADD CONSTRAINT "verb_tabelle_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vokabel_liste" ADD CONSTRAINT "vokabel_liste_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vokabel_stand" ADD CONSTRAINT "vokabel_stand_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vokabel_stand" ADD CONSTRAINT "vokabel_stand_liste_id_vokabel_liste_id_fk" FOREIGN KEY ("liste_id") REFERENCES "public"."vokabel_liste"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "verb_tabelle_thema_idx" ON "verb_tabelle" USING btree ("thema_id");--> statement-breakpoint
CREATE INDEX "vokabel_liste_thema_idx" ON "vokabel_liste" USING btree ("thema_id");--> statement-breakpoint
CREATE INDEX "vokabel_liste_user_idx" ON "vokabel_liste" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "vokabel_stand_faellig_idx" ON "vokabel_stand" USING btree ("user_id","faellig_am");
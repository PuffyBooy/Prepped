-- Etappe 10: Lernseiten-Ansichten (Spickzettel, Kapitel, Zeitstrahl) und Fach-Typen (Schalter lernseiten_ansichten).
--   fach_typ:          Typ eines Fachs (sprache | mathe_naturwiss | text_gesellschaft | sonstiges), sonst aus dem Namen abgeleitet
--   seiten_ansicht:    gewählte Ansicht pro Person und Lernseite
--   stoff_seite.ansicht_vorschlag: Start-Ansicht, die die KI beim Bauen vorschlägt
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   DROP TABLE "seiten_ansicht"; DROP TABLE "fach_typ";
--   ALTER TABLE "stoff_seite" DROP COLUMN "ansicht_vorschlag";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
CREATE TABLE "fach_typ" (
	"slug" text PRIMARY KEY NOT NULL,
	"typ" text NOT NULL,
	"geaendert_von" text,
	"geaendert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seiten_ansicht" (
	"user_id" text NOT NULL,
	"seite_id" integer NOT NULL,
	"ansicht" text NOT NULL,
	"geaendert_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seiten_ansicht_user_id_seite_id_pk" PRIMARY KEY("user_id","seite_id")
);
--> statement-breakpoint
ALTER TABLE "stoff_seite" ADD COLUMN "ansicht_vorschlag" text;--> statement-breakpoint
ALTER TABLE "fach_typ" ADD CONSTRAINT "fach_typ_geaendert_von_user_id_fk" FOREIGN KEY ("geaendert_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seiten_ansicht" ADD CONSTRAINT "seiten_ansicht_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seiten_ansicht" ADD CONSTRAINT "seiten_ansicht_seite_id_stoff_seite_id_fk" FOREIGN KEY ("seite_id") REFERENCES "public"."stoff_seite"("id") ON DELETE cascade ON UPDATE no action;

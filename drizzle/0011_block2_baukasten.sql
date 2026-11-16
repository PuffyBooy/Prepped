CREATE TABLE "fach_info" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ki_auftrag" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"art" text NOT NULL,
	"thema_id" text NOT NULL,
	"seite_id" integer,
	"vorlage" text DEFAULT 'eigen' NOT NULL,
	"auftrag" text DEFAULT '' NOT NULL,
	"material_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'wartet' NOT NULL,
	"ergebnis" jsonb,
	"fehler" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"fertig_am" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ki_nutzung" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"zweck" text NOT NULL,
	"modell" text NOT NULL,
	"eingabe_tokens" integer DEFAULT 0 NOT NULL,
	"ausgabe_tokens" integer DEFAULT 0 NOT NULL,
	"kosten_mikro" bigint DEFAULT 0 NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "material" (
	"id" serial PRIMARY KEY NOT NULL,
	"besitzer_id" text,
	"thema_id" text,
	"art" text NOT NULL,
	"titel" text NOT NULL,
	"dateiname" text DEFAULT '' NOT NULL,
	"datei" text DEFAULT '' NOT NULL,
	"typ" text DEFAULT '' NOT NULL,
	"groesse" bigint DEFAULT 0 NOT NULL,
	"url" text DEFAULT '' NOT NULL,
	"text" text,
	"urheberrecht_bestaetigt" boolean DEFAULT false NOT NULL,
	"herkunft_mitschrift_id" integer,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stoff_seite" (
	"id" serial PRIMARY KEY NOT NULL,
	"thema_id" text NOT NULL,
	"slug" text NOT NULL,
	"titel" text NOT NULL,
	"beschreibung" text DEFAULT '' NOT NULL,
	"ordner" text DEFAULT '' NOT NULL,
	"reihenfolge" integer DEFAULT 100 NOT NULL,
	"sichtbar" boolean DEFAULT false NOT NULL,
	"bloecke" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"erstellt_von" text,
	"aktualisiert_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stoff_seite_version" (
	"id" serial PRIMARY KEY NOT NULL,
	"seite_id" integer NOT NULL,
	"titel" text NOT NULL,
	"bloecke" jsonb NOT NULL,
	"grund" text DEFAULT '' NOT NULL,
	"von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stoff_thema" (
	"id" serial PRIMARY KEY NOT NULL,
	"fach" text NOT NULL,
	"slug" text NOT NULL,
	"titel" text NOT NULL,
	"datum" text NOT NULL,
	"beschreibung" text DEFAULT '' NOT NULL,
	"sichtbar" boolean DEFAULT false NOT NULL,
	"nachschlagen" boolean DEFAULT false NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mitschrift" ADD COLUMN "kurs_id" integer;--> statement-breakpoint
ALTER TABLE "mitschrift" ADD COLUMN "antwort" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "mitschrift" ADD COLUMN "geprueft_von" text;--> statement-breakpoint
ALTER TABLE "mitschrift" ADD COLUMN "geprueft_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fach_info" ADD CONSTRAINT "fach_info_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ki_auftrag" ADD CONSTRAINT "ki_auftrag_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ki_auftrag" ADD CONSTRAINT "ki_auftrag_seite_id_stoff_seite_id_fk" FOREIGN KEY ("seite_id") REFERENCES "public"."stoff_seite"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ki_nutzung" ADD CONSTRAINT "ki_nutzung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material" ADD CONSTRAINT "material_besitzer_id_user_id_fk" FOREIGN KEY ("besitzer_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stoff_seite" ADD CONSTRAINT "stoff_seite_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stoff_seite" ADD CONSTRAINT "stoff_seite_aktualisiert_von_user_id_fk" FOREIGN KEY ("aktualisiert_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stoff_seite_version" ADD CONSTRAINT "stoff_seite_version_seite_id_stoff_seite_id_fk" FOREIGN KEY ("seite_id") REFERENCES "public"."stoff_seite"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stoff_seite_version" ADD CONSTRAINT "stoff_seite_version_von_user_id_fk" FOREIGN KEY ("von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stoff_thema" ADD CONSTRAINT "stoff_thema_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ki_auftrag_user_idx" ON "ki_auftrag" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "ki_auftrag_seite_idx" ON "ki_auftrag" USING btree ("seite_id");--> statement-breakpoint
CREATE INDEX "ki_nutzung_user_idx" ON "ki_nutzung" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "material_besitzer_idx" ON "material" USING btree ("besitzer_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "material_thema_idx" ON "material" USING btree ("thema_id");--> statement-breakpoint
CREATE UNIQUE INDEX "stoff_seite_thema_idx" ON "stoff_seite" USING btree ("thema_id","slug");--> statement-breakpoint
CREATE INDEX "stoff_seite_version_idx" ON "stoff_seite_version" USING btree ("seite_id","erstellt_am");--> statement-breakpoint
CREATE UNIQUE INDEX "stoff_thema_fach_slug_idx" ON "stoff_thema" USING btree ("fach","slug");--> statement-breakpoint
ALTER TABLE "mitschrift" ADD CONSTRAINT "mitschrift_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mitschrift" ADD CONSTRAINT "mitschrift_geprueft_von_user_id_fk" FOREIGN KEY ("geprueft_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mitschrift_kurs_idx" ON "mitschrift" USING btree ("kurs_id");
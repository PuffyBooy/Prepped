CREATE TABLE "webbild" (
	"id" serial PRIMARY KEY NOT NULL,
	"material_id" integer NOT NULL,
	"quelle" text NOT NULL,
	"quelle_name" text DEFAULT '' NOT NULL,
	"schluessel" text NOT NULL,
	"datei_seite" text DEFAULT '' NOT NULL,
	"titel" text DEFAULT '' NOT NULL,
	"urheber" text DEFAULT '' NOT NULL,
	"lizenz" text NOT NULL,
	"lizenz_url" text DEFAULT '' NOT NULL,
	"lizenz_art" text NOT NULL,
	"original_url" text DEFAULT '' NOT NULL,
	"sha256" text DEFAULT '' NOT NULL,
	"suche" text DEFAULT '' NOT NULL,
	"pruefung" jsonb,
	"gesperrt" boolean DEFAULT false NOT NULL,
	"gesperrt_grund" text DEFAULT '' NOT NULL,
	"abgerufen_am" timestamp with time zone DEFAULT now() NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "meldung" ADD COLUMN "material_id" integer;--> statement-breakpoint
ALTER TABLE "webbild" ADD CONSTRAINT "webbild_material_id_material_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."material"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "webbild_material_idx" ON "webbild" USING btree ("material_id");--> statement-breakpoint
CREATE INDEX "webbild_schluessel_idx" ON "webbild" USING btree ("schluessel");--> statement-breakpoint
ALTER TABLE "meldung" ADD CONSTRAINT "meldung_material_id_material_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."material"("id") ON DELETE set null ON UPDATE no action;
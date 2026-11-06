CREATE TABLE "pruefung" (
	"id" serial PRIMARY KEY NOT NULL,
	"fach" text NOT NULL,
	"art" text NOT NULL,
	"titel" text NOT NULL,
	"datum" date NOT NULL,
	"themen" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notiz" text DEFAULT '' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "pruefung_datum_idx" ON "pruefung" USING btree ("datum");
CREATE TABLE "einbettung" (
	"id" serial PRIMARY KEY NOT NULL,
	"href" text NOT NULL,
	"teil" integer NOT NULL,
	"titel" text NOT NULL,
	"unter" text DEFAULT '' NOT NULL,
	"text" text NOT NULL,
	"hash" text NOT NULL,
	"modell" text NOT NULL,
	"vektor" "bytea" NOT NULL,
	"aktualisiert" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "einbettung_href_teil_idx" ON "einbettung" USING btree ("href","teil");
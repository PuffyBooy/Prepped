CREATE TABLE "messwert" (
	"id" serial PRIMARY KEY NOT NULL,
	"zeit" timestamp with time zone NOT NULL,
	"stufe" text DEFAULT 'minute' NOT NULL,
	"art" text NOT NULL,
	"name" text NOT NULL,
	"anzahl" integer DEFAULT 0 NOT NULL,
	"fehler" integer DEFAULT 0 NOT NULL,
	"summe_ms" bigint DEFAULT 0 NOT NULL,
	"max_ms" integer DEFAULT 0 NOT NULL,
	"p95_ms" integer DEFAULT 0 NOT NULL,
	"wert" double precision
);
--> statement-breakpoint
CREATE UNIQUE INDEX "messwert_eindeutig_idx" ON "messwert" USING btree ("zeit","stufe","art","name");--> statement-breakpoint
CREATE INDEX "messwert_art_zeit_idx" ON "messwert" USING btree ("art","zeit");--> statement-breakpoint
-- langsame Abfragen für Admin → Überwachung (braucht shared_preload_libraries, siehe docker-compose.yml); ohne Rechte einfach weiter
DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_stat_statements; EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'pg_stat_statements nicht verfügbar: %', SQLERRM; END $$;

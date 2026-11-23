CREATE TABLE "job" (
	"id" serial PRIMARY KEY NOT NULL,
	"art" text NOT NULL,
	"schluessel" text,
	"daten" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'wartet' NOT NULL,
	"prioritaet" integer DEFAULT 5 NOT NULL,
	"versuche" integer DEFAULT 0 NOT NULL,
	"max_versuche" integer DEFAULT 3 NOT NULL,
	"faellig_am" timestamp with time zone DEFAULT now() NOT NULL,
	"gesperrt_bis" timestamp with time zone,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"gestartet_am" timestamp with time zone,
	"fertig_am" timestamp with time zone,
	"fehler" text DEFAULT '' NOT NULL,
	"user_id" text
);
--> statement-breakpoint
CREATE INDEX "job_offen_idx" ON "job" USING btree ("status","faellig_am");--> statement-breakpoint
CREATE UNIQUE INDEX "job_schluessel_offen_idx" ON "job" USING btree ("schluessel") WHERE status in ('wartet', 'laeuft');
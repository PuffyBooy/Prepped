CREATE TABLE "schul_anfrage" (
	"id" serial PRIMARY KEY NOT NULL,
	"schule" text NOT NULL,
	"ort" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"rolle" text NOT NULL,
	"email" text NOT NULL,
	"nachricht" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'neu' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "schul_anfrage_erstellt_idx" ON "schul_anfrage" USING btree ("erstellt_am");
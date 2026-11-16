CREATE TABLE "besuch" (
	"id" serial PRIMARY KEY NOT NULL,
	"tag" text NOT NULL,
	"pfad" text NOT NULL,
	"besucher" text NOT NULL,
	"neu" boolean DEFAULT false NOT NULL,
	"quelle" text DEFAULT '' NOT NULL,
	"geraet" text DEFAULT '' NOT NULL,
	"angemeldet" boolean DEFAULT false NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "besuch_tag_idx" ON "besuch" USING btree ("tag");
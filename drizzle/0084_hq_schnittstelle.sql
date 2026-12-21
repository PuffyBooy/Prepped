CREATE TABLE "hq_aktion_anfrage" (
	"anfrage" text PRIMARY KEY NOT NULL,
	"aktion" text NOT NULL,
	"status" integer NOT NULL,
	"antwort" jsonb NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hq_einsicht" (
	"id" serial PRIMARY KEY NOT NULL,
	"konto_id" text NOT NULL,
	"grund" text NOT NULL,
	"akteur" text DEFAULT '' NOT NULL,
	"akteur_rolle" text DEFAULT '' NOT NULL,
	"dauer_min" integer NOT NULL,
	"von" timestamp with time zone DEFAULT now() NOT NULL,
	"bis" timestamp with time zone NOT NULL,
	"beendet_am" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "hq_schluessel" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"praefix" text NOT NULL,
	"hash" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"erstellt_von" text,
	"gesperrt_am" timestamp with time zone,
	"gesperrt_von" text,
	"zuletzt_benutzt_am" timestamp with time zone,
	CONSTRAINT "hq_schluessel_hash_unique" UNIQUE("hash")
);
--> statement-breakpoint
ALTER TABLE "hq_einsicht" ADD CONSTRAINT "hq_einsicht_konto_id_user_id_fk" FOREIGN KEY ("konto_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hq_schluessel" ADD CONSTRAINT "hq_schluessel_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hq_schluessel" ADD CONSTRAINT "hq_schluessel_gesperrt_von_user_id_fk" FOREIGN KEY ("gesperrt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hq_einsicht_konto_idx" ON "hq_einsicht" USING btree ("konto_id","bis");--> statement-breakpoint
CREATE INDEX "hq_schluessel_gesperrt_idx" ON "hq_schluessel" USING btree ("gesperrt_am");
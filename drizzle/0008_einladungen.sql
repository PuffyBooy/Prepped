CREATE TABLE "einladung" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"rolle" text NOT NULL,
	"klasse_id" integer,
	"email" text,
	"notiz" text DEFAULT '' NOT NULL,
	"max_nutzungen" integer DEFAULT 1 NOT NULL,
	"nutzungen" integer DEFAULT 0 NOT NULL,
	"gueltig_bis" timestamp with time zone NOT NULL,
	"widerrufen" boolean DEFAULT false NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"zuletzt_genutzt" timestamp with time zone,
	CONSTRAINT "einladung_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "einladung" ADD CONSTRAINT "einladung_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "einladung" ADD CONSTRAINT "einladung_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "einladung_erstellt_idx" ON "einladung" USING btree ("erstellt_am");
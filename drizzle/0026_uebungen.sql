CREATE TABLE "fehlerheft" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"schluessel" text NOT NULL,
	"quelle" text NOT NULL,
	"thema_id" text,
	"titel" text DEFAULT '' NOT NULL,
	"frage" text NOT NULL,
	"deine" text DEFAULT '' NOT NULL,
	"loesung" text DEFAULT '' NOT NULL,
	"block" jsonb NOT NULL,
	"wie_oft" integer DEFAULT 1 NOT NULL,
	"erledigt" boolean DEFAULT false NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uebungs_versuch" (
	"id" serial PRIMARY KEY NOT NULL,
	"set_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"modus" text NOT NULL,
	"richtig" integer NOT NULL,
	"gesamt" integer NOT NULL,
	"note" integer,
	"dauer_sek" integer,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uebungsset" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"titel" text NOT NULL,
	"fach" text NOT NULL,
	"themen" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"arten" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"schwierigkeit" text DEFAULT 'gemischt' NOT NULL,
	"anzahl" integer DEFAULT 15 NOT NULL,
	"pruefung_id" integer,
	"bloecke" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'wartet' NOT NULL,
	"fehler" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fehlerheft" ADD CONSTRAINT "fehlerheft_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uebungs_versuch" ADD CONSTRAINT "uebungs_versuch_set_id_uebungsset_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."uebungsset"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uebungs_versuch" ADD CONSTRAINT "uebungs_versuch_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uebungsset" ADD CONSTRAINT "uebungsset_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uebungsset" ADD CONSTRAINT "uebungsset_pruefung_id_pruefung_id_fk" FOREIGN KEY ("pruefung_id") REFERENCES "public"."pruefung"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "fehlerheft_schluessel_idx" ON "fehlerheft" USING btree ("user_id","schluessel");--> statement-breakpoint
CREATE INDEX "fehlerheft_user_idx" ON "fehlerheft" USING btree ("user_id","erledigt");--> statement-breakpoint
CREATE INDEX "uebungs_versuch_set_idx" ON "uebungs_versuch" USING btree ("set_id");--> statement-breakpoint
CREATE INDEX "uebungsset_user_idx" ON "uebungsset" USING btree ("user_id","aktualisiert_am");--> statement-breakpoint
-- Row-Level-Security (wie drizzle/0023_rls_persoenlich.sql): nur die eigenen Zeilen
ALTER TABLE uebungsset ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON uebungsset FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());--> statement-breakpoint
ALTER TABLE uebungs_versuch ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON uebungs_versuch FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());--> statement-breakpoint
ALTER TABLE fehlerheft ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON fehlerheft FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());

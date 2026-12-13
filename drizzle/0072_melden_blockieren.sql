-- Kinderschutz (DSA Art. 16/17): Personen blockieren (lib/blockieren.ts) und Meldungen zu Personen, Gruppen und
-- Gruppeninhalten (lib/meldungen.ts: art, betroffene Person, gemeldeter Inhalt). Alte Meldungen bleiben art = 'seite'.
CREATE TABLE "blockierung" (
	"user_id" text NOT NULL,
	"blockiert_id" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blockierung_user_id_blockiert_id_pk" PRIMARY KEY("user_id","blockiert_id")
);
--> statement-breakpoint
ALTER TABLE "meldung" ADD COLUMN "art" text DEFAULT 'seite' NOT NULL;--> statement-breakpoint
ALTER TABLE "meldung" ADD COLUMN "ziel_user_id" text;--> statement-breakpoint
ALTER TABLE "meldung" ADD COLUMN "objekt_id" integer;--> statement-breakpoint
ALTER TABLE "meldung" ADD COLUMN "objekt_text" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "blockierung" ADD CONSTRAINT "blockierung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blockierung" ADD CONSTRAINT "blockierung_blockiert_id_user_id_fk" FOREIGN KEY ("blockiert_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "blockierung_blockiert_idx" ON "blockierung" USING btree ("blockiert_id");--> statement-breakpoint
ALTER TABLE "meldung" ADD CONSTRAINT "meldung_ziel_user_id_user_id_fk" FOREIGN KEY ("ziel_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "meldung_ziel_idx" ON "meldung" USING btree ("ziel_user_id","bearbeitet_am");
-- Ausbau interaktives Lernen (14.12.2026): Paket C/D, Bilder-Quiz/Antippstellen, „App arbeitet mit dir“ 3, 5–9, 12–14.
-- Jeder Teil hängt seine Änderungen unten an (getrennt mit der Breakpoint-Zeile von Drizzle). Snapshot kommt beim Zusammenführen.
SELECT 1;
--> statement-breakpoint
-- Teil „lehrer“ (klassen_puls, lehrer_live, stolperstellen): Klassen-Puls im Konto ausschaltbar, Antworten je Aufgabe
ALTER TABLE "user" ADD COLUMN "klassen_puls_aus" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE TABLE "aufgabe_antwort" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"quelle" text NOT NULL,
	"block_id" text NOT NULL,
	"nr" integer DEFAULT 0 NOT NULL,
	"thema_id" text,
	"fach" text,
	"richtig" boolean NOT NULL,
	"fehlerart" text,
	"versuche" integer DEFAULT 1 NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"zuletzt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "aufgabe_antwort" ADD CONSTRAINT "aufgabe_antwort_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "aufgabe_antwort_eindeutig_idx" ON "aufgabe_antwort" USING btree ("user_id","quelle","block_id","nr");
--> statement-breakpoint
CREATE INDEX "aufgabe_antwort_quelle_idx" ON "aufgabe_antwort" USING btree ("quelle");
--> statement-breakpoint
CREATE INDEX "aufgabe_antwort_zuletzt_idx" ON "aufgabe_antwort" USING btree ("zuletzt_am");
--> statement-breakpoint
ALTER TABLE aufgabe_antwort ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY eigene ON aufgabe_antwort FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());

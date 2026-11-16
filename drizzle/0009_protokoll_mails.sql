CREATE TABLE "mail_ausgang" (
	"id" serial PRIMARY KEY NOT NULL,
	"an" text NOT NULL,
	"betreff" text NOT NULL,
	"html" text NOT NULL,
	"text" text NOT NULL,
	"art" text DEFAULT '' NOT NULL,
	"antwort_an" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"gesendet_am" timestamp with time zone,
	"versuche" integer DEFAULT 0 NOT NULL,
	"fehler" text DEFAULT '' NOT NULL,
	"gesperrt_bis" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "protokoll" (
	"id" serial PRIMARY KEY NOT NULL,
	"zeit" timestamp with time zone DEFAULT now() NOT NULL,
	"stufe" text NOT NULL,
	"bereich" text NOT NULL,
	"text" text NOT NULL,
	"wer_id" text,
	"wer" text DEFAULT '' NOT NULL,
	"ip" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "protokoll" ADD CONSTRAINT "protokoll_wer_id_user_id_fk" FOREIGN KEY ("wer_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mail_ausgang_offen_idx" ON "mail_ausgang" USING btree ("gesendet_am","gesperrt_bis");--> statement-breakpoint
CREATE INDEX "protokoll_zeit_idx" ON "protokoll" USING btree ("zeit");--> statement-breakpoint
CREATE INDEX "protokoll_bereich_idx" ON "protokoll" USING btree ("bereich","zeit");
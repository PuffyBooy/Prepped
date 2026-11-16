CREATE TABLE "erinnerung_versand" (
	"id" serial PRIMARY KEY NOT NULL,
	"art" text NOT NULL,
	"bezug_id" integer NOT NULL,
	"user_id" text DEFAULT '' NOT NULL,
	"stufe" text NOT NULL,
	"gesendet_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mail_abmeldung" (
	"user_id" text NOT NULL,
	"art" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mail_abmeldung_user_id_art_pk" PRIMARY KEY("user_id","art")
);
--> statement-breakpoint
ALTER TABLE "mail_abmeldung" ADD CONSTRAINT "mail_abmeldung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "erinnerung_versand_idx" ON "erinnerung_versand" USING btree ("art","bezug_id","user_id","stufe");
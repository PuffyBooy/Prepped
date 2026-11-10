CREATE TABLE "tutor_freischaltung" (
	"user_id" text PRIMARY KEY NOT NULL,
	"eigenes_limit" integer,
	"bonus" integer DEFAULT 0 NOT NULL,
	"bonus_tag" date,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tutor_freischaltung" ADD CONSTRAINT "tutor_freischaltung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
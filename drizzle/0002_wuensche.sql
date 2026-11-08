CREATE TABLE "wunsch" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"fach" text,
	"thema" text,
	"text" text NOT NULL,
	"status" text DEFAULT 'offen' NOT NULL,
	"antwort" text DEFAULT '' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"erledigt_am" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "wunsch_stimme" (
	"wunsch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wunsch_stimme_wunsch_id_user_id_pk" PRIMARY KEY("wunsch_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "wunsch" ADD CONSTRAINT "wunsch_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wunsch_stimme" ADD CONSTRAINT "wunsch_stimme_wunsch_id_wunsch_id_fk" FOREIGN KEY ("wunsch_id") REFERENCES "public"."wunsch"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wunsch_stimme" ADD CONSTRAINT "wunsch_stimme_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wunsch_status_idx" ON "wunsch" USING btree ("status");--> statement-breakpoint
CREATE INDEX "wunsch_user_idx" ON "wunsch" USING btree ("user_id","erstellt_am");
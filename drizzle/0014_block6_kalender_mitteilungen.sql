CREATE TABLE "kalender_token" (
	"user_id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"zuletzt_abgerufen" timestamp with time zone,
	CONSTRAINT "kalender_token_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "kurs_mitteilung" (
	"id" serial PRIMARY KEY NOT NULL,
	"kurs_id" integer NOT NULL,
	"text" text NOT NULL,
	"von_id" text,
	"per_mail" boolean DEFAULT false NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "kalender_token" ADD CONSTRAINT "kalender_token_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs_mitteilung" ADD CONSTRAINT "kurs_mitteilung_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs_mitteilung" ADD CONSTRAINT "kurs_mitteilung_von_id_user_id_fk" FOREIGN KEY ("von_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kurs_mitteilung_kurs_idx" ON "kurs_mitteilung" USING btree ("kurs_id","erstellt_am");
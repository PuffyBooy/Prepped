CREATE TABLE "umfrage_antwort" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"stelle" text NOT NULL,
	"wert" integer NOT NULL,
	"gruende" text DEFAULT '' NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"bezug" text DEFAULT '' NOT NULL,
	"fach" text DEFAULT '' NOT NULL,
	"seite" text DEFAULT '' NOT NULL,
	"rolle" text DEFAULT '' NOT NULL,
	"schule_id" integer,
	"feedback_id" integer,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "umfrage_gezeigt" (
	"user_id" text NOT NULL,
	"stelle" text NOT NULL,
	"zuletzt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"anzahl" integer DEFAULT 0 NOT NULL,
	"weg_am" timestamp with time zone,
	"weg_anzahl" integer DEFAULT 0 NOT NULL,
	"beantwortet_am" timestamp with time zone,
	CONSTRAINT "umfrage_gezeigt_user_id_stelle_pk" PRIMARY KEY("user_id","stelle")
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "umfragen_aus" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "umfrage_antwort" ADD CONSTRAINT "umfrage_antwort_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "umfrage_antwort" ADD CONSTRAINT "umfrage_antwort_schule_id_schule_id_fk" FOREIGN KEY ("schule_id") REFERENCES "public"."schule"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "umfrage_antwort" ADD CONSTRAINT "umfrage_antwort_feedback_id_feedback_id_fk" FOREIGN KEY ("feedback_id") REFERENCES "public"."feedback"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "umfrage_gezeigt" ADD CONSTRAINT "umfrage_gezeigt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "umfrage_antwort_stelle_idx" ON "umfrage_antwort" USING btree ("stelle","erstellt_am");--> statement-breakpoint
CREATE UNIQUE INDEX "umfrage_antwort_einmal_idx" ON "umfrage_antwort" USING btree ("user_id","stelle","bezug");--> statement-breakpoint
CREATE INDEX "umfrage_gezeigt_zeit_idx" ON "umfrage_gezeigt" USING btree ("user_id","zuletzt_am");
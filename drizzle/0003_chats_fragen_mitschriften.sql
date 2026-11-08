CREATE TABLE "lehrer_frage" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"fach" text,
	"thema" text,
	"text" text NOT NULL,
	"status" text DEFAULT 'offen' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"geklaert_am" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "mitschrift" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"fach" text,
	"thema" text,
	"notiz" text DEFAULT '' NOT NULL,
	"dateiname" text NOT NULL,
	"datei" text NOT NULL,
	"groesse" integer NOT NULL,
	"typ" text NOT NULL,
	"status" text DEFAULT 'neu' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mitschrift_datei_unique" UNIQUE("datei")
);
--> statement-breakpoint
CREATE TABLE "tutor_chat" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"bereich" text NOT NULL,
	"titel" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tutor_nachricht" (
	"id" serial PRIMARY KEY NOT NULL,
	"chat_id" integer NOT NULL,
	"rolle" text NOT NULL,
	"text" text NOT NULL,
	"mit_foto" boolean DEFAULT false NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lehrer_frage" ADD CONSTRAINT "lehrer_frage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mitschrift" ADD CONSTRAINT "mitschrift_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_chat" ADD CONSTRAINT "tutor_chat_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_nachricht" ADD CONSTRAINT "tutor_nachricht_chat_id_tutor_chat_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."tutor_chat"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lehrer_frage_status_idx" ON "lehrer_frage" USING btree ("status");--> statement-breakpoint
CREATE INDEX "lehrer_frage_user_idx" ON "lehrer_frage" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "mitschrift_user_idx" ON "mitschrift" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "mitschrift_status_idx" ON "mitschrift" USING btree ("status");--> statement-breakpoint
CREATE INDEX "tutor_chat_user_idx" ON "tutor_chat" USING btree ("user_id","aktualisiert_am");--> statement-breakpoint
CREATE INDEX "tutor_nachricht_chat_idx" ON "tutor_nachricht" USING btree ("chat_id","id");
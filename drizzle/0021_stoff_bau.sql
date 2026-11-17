CREATE TABLE "stoff_bau" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"fach" text NOT NULL,
	"stufe" integer,
	"wofuer" text DEFAULT '' NOT NULL,
	"pruefung_id" integer,
	"hinweis" text DEFAULT '' NOT NULL,
	"material_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'plant' NOT NULL,
	"plan" jsonb,
	"fehler" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"fertig_am" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD CONSTRAINT "stoff_bau_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD CONSTRAINT "stoff_bau_pruefung_id_pruefung_id_fk" FOREIGN KEY ("pruefung_id") REFERENCES "public"."pruefung"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stoff_bau_user_idx" ON "stoff_bau" USING btree ("user_id","erstellt_am");
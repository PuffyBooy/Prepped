ALTER TABLE "material" ADD COLUMN "auszug" text;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "auszug_status" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "auszug_fehler" text;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "auszug_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "seiten" integer;
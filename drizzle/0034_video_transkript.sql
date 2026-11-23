ALTER TABLE "material" ADD COLUMN "transkript" text;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "transkript_status" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "transkript_fehler" text;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "transkript_quelle" text;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "transkript_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "dauer_sek" integer;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "mitschrift" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "mitschrift_datum" date;
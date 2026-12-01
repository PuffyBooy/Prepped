ALTER TABLE "stoff_bau" ALTER COLUMN "fach" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD COLUMN "kurs_id" integer;--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD COLUMN "kosten_mikro" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stoff_bau" ADD CONSTRAINT "stoff_bau_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "lehrer_frage" ADD COLUMN "kurs_id" integer;--> statement-breakpoint
ALTER TABLE "wunsch" ADD COLUMN "kurs_id" integer;--> statement-breakpoint
ALTER TABLE "lehrer_frage" ADD CONSTRAINT "lehrer_frage_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wunsch" ADD CONSTRAINT "wunsch_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE set null ON UPDATE no action;
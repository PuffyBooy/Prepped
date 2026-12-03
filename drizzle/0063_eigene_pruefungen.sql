ALTER TABLE "pruefung" ADD COLUMN "nur_fuer" text;--> statement-breakpoint
ALTER TABLE "pruefung" ADD CONSTRAINT "pruefung_nur_fuer_user_id_fk" FOREIGN KEY ("nur_fuer") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pruefung_nur_fuer_idx" ON "pruefung" USING btree ("nur_fuer");
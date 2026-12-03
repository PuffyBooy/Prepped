CREATE INDEX "feedback_user_idx" ON "feedback" USING btree ("user_id","beantwortet_am");--> statement-breakpoint
CREATE INDEX "lehrer_frage_kurs_idx" ON "lehrer_frage" USING btree ("kurs_id","status");--> statement-breakpoint
CREATE INDEX "meldung_user_idx" ON "meldung" USING btree ("user_id","bearbeitet_am");--> statement-breakpoint
CREATE INDEX "stoff_vorschlag_von_idx" ON "stoff_vorschlag" USING btree ("von_id","erledigt_am");--> statement-breakpoint
CREATE INDEX "user_username_lower_idx" ON "user" USING btree (lower("username"));--> statement-breakpoint
CREATE INDEX "user_email_lower_idx" ON "user" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "user_username_platt_idx" ON "user" USING btree (regexp_replace(lower("username"), '[._-]', '', 'g'));--> statement-breakpoint
CREATE INDEX "wunsch_kurs_idx" ON "wunsch" USING btree ("kurs_id","status");
DROP INDEX "podcast_thema_idx";--> statement-breakpoint
ALTER TABLE "podcast" ADD COLUMN "seite_id" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "podcast_thema_seite_idx" ON "podcast" USING btree ("thema_id","seite_id");
ALTER TABLE "material" ADD COLUMN "sha256" text;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "verkleinern_status" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "verkleinern_vorher" bigint;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "verkleinern_fehler" text;--> statement-breakpoint
CREATE INDEX "material_sha256_idx" ON "material" USING btree ("sha256");--> statement-breakpoint
CREATE INDEX "material_datei_idx" ON "material" USING btree ("datei");
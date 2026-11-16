ALTER TABLE "einladung" ADD COLUMN "code" text;--> statement-breakpoint
ALTER TABLE "einladung" ADD CONSTRAINT "einladung_code_unique" UNIQUE("code");
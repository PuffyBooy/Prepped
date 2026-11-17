-- Gymnasium: nur 1. bis 8. Klasse
UPDATE "klasse" SET "stufe" = NULL WHERE "stufe" > 8;--> statement-breakpoint
UPDATE "thema_info" SET "stufe" = NULL WHERE "stufe" > 8;--> statement-breakpoint
UPDATE "stoff_bau" SET "stufe" = NULL WHERE "stufe" > 8;

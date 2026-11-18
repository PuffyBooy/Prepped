-- Tokens aus Links nur noch als Fingerabdruck nachschlagen (lib/geheim.ts tokenHash).
-- Die Spalte "token" behält den Link nur noch verschlüsselt fürs Anzeigen (AES-256-GCM, Schlüssel aus BETTER_AUTH_SECRET);
-- bestehende Klartext-Werte stellt der Aufräum-Job beim nächsten Lauf um (lib/aufraeumen.ts).
ALTER TABLE "kalender_token" ADD COLUMN "token_hash" text;--> statement-breakpoint
UPDATE "kalender_token" SET "token_hash" = encode(sha256(convert_to("token", 'UTF8')), 'hex');--> statement-breakpoint
ALTER TABLE "kalender_token" ALTER COLUMN "token_hash" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "kalender_token" DROP CONSTRAINT "kalender_token_token_unique";--> statement-breakpoint
ALTER TABLE "kalender_token" ADD CONSTRAINT "kalender_token_token_hash_unique" UNIQUE("token_hash");--> statement-breakpoint
ALTER TABLE "einladung" ADD COLUMN "token_hash" text;--> statement-breakpoint
UPDATE "einladung" SET "token_hash" = encode(sha256(convert_to("token", 'UTF8')), 'hex');--> statement-breakpoint
ALTER TABLE "einladung" ALTER COLUMN "token_hash" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "einladung" DROP CONSTRAINT "einladung_token_unique";--> statement-breakpoint
ALTER TABLE "einladung" ADD CONSTRAINT "einladung_token_hash_unique" UNIQUE("token_hash");
--> statement-breakpoint
-- Better Auth speichert Verifizierungs-Tokens jetzt nur als Hash (lib/auth.ts verification.storeIdentifier = "hashed"):
-- vorhandene Einträge gleich umstellen (SHA-256, base64url ohne „=“ – wie Better Auth)
UPDATE "verification" SET "identifier" = translate(rtrim(encode(sha256(convert_to("identifier", 'UTF8')), 'base64'), '='), '+/', '-_');

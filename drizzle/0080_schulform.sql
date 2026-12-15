-- Schalter „schulform“ (lib/schulform.ts): selbst gewählte Schulform pro Person (null = keine Wahl, dann aus der Hauptschule).
-- Nummer 0080 (0079 ist für PR #166 reserviert); „when“ im Journal liegt bewusst über allen anderen.
ALTER TABLE "user" ADD COLUMN "schulform" text;

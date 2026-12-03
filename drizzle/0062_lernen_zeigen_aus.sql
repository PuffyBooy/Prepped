-- „Wer lernt was“ / Lerntage im Mini-Profil datenschutzfreundlich: neue Konten zeigen ihren Gruppen erst etwas, wenn sie
-- es im Konto (Daten & Privatsphäre → „Was ich lerne“) selbst einschalten. Gilt auch für bestehende Konten (Entscheidung
-- 3.12.2026: Opt-in für alle) – bisher war es nur für Tester:innen sichtbar, und niemand hat aktiv eingeschaltet.
--
-- Zurück: ALTER TABLE "user" ALTER COLUMN "lernen_zeigen" SET DEFAULT true;
ALTER TABLE "user" ALTER COLUMN "lernen_zeigen" SET DEFAULT false;
UPDATE "user" SET "lernen_zeigen" = false WHERE "lernen_zeigen";

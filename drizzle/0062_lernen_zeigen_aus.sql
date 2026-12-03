-- „Wer lernt was“ / Lerntage im Mini-Profil datenschutzfreundlich: neue Konten zeigen ihren Gruppen erst etwas, wenn sie
-- es im Konto (Daten & Privatsphäre → „Was ich lerne“) selbst einschalten. Bestehende Konten bleiben, wie sie sind –
-- ihre Wahl kennen wir nicht (wer schon ausgeschaltet hat, bleibt aus; wer an ist, bleibt an).
--
-- Zurück: ALTER TABLE "user" ALTER COLUMN "lernen_zeigen" SET DEFAULT true;
ALTER TABLE "user" ALTER COLUMN "lernen_zeigen" SET DEFAULT false;

/**
 * Herkunfts-Kennzeichen (UTM) für unsere Links (lib/kennzeichen.ts).
 *
 *   npx tsx tests/einheit/kennzeichen.ts
 */
import assert from "node:assert/strict";
import { kennzeichenWort, mitKennzeichen } from "@/lib/kennzeichen";

let fehler = 0;
let anzahl = 0;
function pruefe(beschreibung: string, f: () => void) {
  anzahl++;
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}

const mail = { quelle: "email", medium: "erinnerung", kampagne: "pruefung_bald" };

pruefe("einfache Adresse", () =>
  assert.equal(mitKennzeichen("https://prepped.at/pruefungen/12", mail), "https://prepped.at/pruefungen/12?utm_source=email&utm_medium=erinnerung&utm_campaign=pruefung_bald"),
);
pruefe("Startseite", () => assert.equal(mitKennzeichen("https://prepped.at", { quelle: "email", medium: "willkommen" }), "https://prepped.at/?utm_source=email&utm_medium=willkommen"));
pruefe("vor dem Anker", () =>
  assert.equal(mitKennzeichen("https://prepped.at/unterricht/kurs/3#pruefungen", mail), "https://prepped.at/unterricht/kurs/3?utm_source=email&utm_medium=erinnerung&utm_campaign=pruefung_bald#pruefungen"),
);
pruefe("vorhandene Abfrage bleibt", () => assert.equal(mitKennzeichen("https://prepped.at/x?a=1", { quelle: "email", medium: "signatur" }), "https://prepped.at/x?a=1&utm_source=email&utm_medium=signatur"));
pruefe("schon gekennzeichnet → unverändert", () => {
  const u = "https://prepped.at/?utm_source=instagram&utm_medium=social";
  assert.equal(mitKennzeichen(u, mail), u);
});
pruefe("mailto unverändert", () => assert.equal(mitKennzeichen("mailto:hello@prepped.at", mail), "mailto:hello@prepped.at"));
pruefe("kaputt unverändert", () => assert.equal(mitKennzeichen("/relativ", mail), "/relativ"));
pruefe("Wörter werden sauber", () => assert.equal(kennzeichenWort(" Matura Tipps Öl! "), "matura_tipps_oel"));
pruefe("leere Quelle → unverändert", () => assert.equal(mitKennzeichen("https://prepped.at/", { quelle: "!!", medium: "social" }), "https://prepped.at/"));
pruefe("Kampagne optional", () => assert.equal(mitKennzeichen("http://localhost:3000/a", { quelle: "tiktok", medium: "social" }), "http://localhost:3000/a?utm_source=tiktok&utm_medium=social"));

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Kennzeichen: ${anzahl} Prüfungen ok.`);

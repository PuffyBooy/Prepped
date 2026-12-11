/**
 * Mehrsprachigkeit (lib/sprache.ts): Adressen pro Sprache, Rückweg von /en/… zur deutschen Seite, Browser-Sprache.
 *
 *   npx tsx tests/einheit/sprache.ts
 */
import assert from "node:assert/strict";
import { acceptLanguageListe, ausAdresse, bevorzugteSprache, fassungen, link, pfadFuer } from "@/lib/sprache";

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

pruefe("Deutsch ohne Vorsilbe", () => assert.equal(pfadFuer("de", "/preise"), "/preise"));
pruefe("Englisch mit eigener Adresse", () => assert.equal(pfadFuer("en", "/preise"), "/en/pricing"));
pruefe("Startseite Englisch", () => assert.equal(pfadFuer("en", "/"), "/en"));
pruefe("Ratgeber-Artikel Englisch", () => assert.equal(pfadFuer("en", "/ratgeber/active-recall"), "/en/guides/active-recall"));
pruefe("nicht übersetzt → null", () => assert.equal(pfadFuer("en", "/login"), null));
pruefe("link bleibt deutsch, wenn nicht übersetzt", () => assert.equal(link("en", "/login"), "/login"));
pruefe("link mit Anker", () => assert.equal(link("en", "/fuer-schulen#anfrage"), "/en/for-schools#anfrage"));
pruefe("Rückweg /en/pricing", () => assert.deepEqual(ausAdresse("/en/pricing"), { sprache: "en", dePfad: "/preise" }));
pruefe("Rückweg /en", () => assert.deepEqual(ausAdresse("/en"), { sprache: "en", dePfad: "/" }));
pruefe("Rückweg /en/ mit Schrägstrich", () => assert.deepEqual(ausAdresse("/en/"), { sprache: "en", dePfad: "/" }));
pruefe("Rückweg Artikel", () => assert.deepEqual(ausAdresse("/en/guides/x"), { sprache: "en", dePfad: "/ratgeber/x" }));
pruefe("/en/login: keine Fassung", () => assert.deepEqual(ausAdresse("/en/login"), { sprache: "en", dePfad: null }));
pruefe("deutsche Adresse", () => assert.equal(ausAdresse("/preise"), null));
pruefe("/de bleibt deutsch (keine Vorsilbe für Standard)", () => assert.equal(ausAdresse("/de/preise"), null));
pruefe("/entdecken ist keine Vorsilbe", () => assert.equal(ausAdresse("/entdecken"), null));
pruefe("Fassungen fester Seiten", () => assert.deepEqual(fassungen("/preise"), { de: "/preise", en: "/en/pricing" }));
pruefe("Artikel: keine automatischen Fassungen", () => assert.deepEqual(fassungen("/ratgeber/x"), {}));
pruefe("Browser en-US", () => assert.equal(bevorzugteSprache(["en-US", "de"]), "en"));
pruefe("Browser fr, de-AT", () => assert.equal(bevorzugteSprache(["fr-FR", "de-AT"]), "de"));
pruefe("Browser nur fr", () => assert.equal(bevorzugteSprache(["fr"]), null));
pruefe("Accept-Language nach q", () => assert.deepEqual(acceptLanguageListe("de;q=0.5, en-GB, fr;q=0"), ["en-GB", "de"]));

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Sprache: ${anzahl} Prüfungen ok.`);

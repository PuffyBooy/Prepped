/**
 * „Warum falsch?“ ohne KI (lib/fehler-diagnose.ts): typische Fehler bei Zahlen, Text und binomischen Formeln –
 * und Fälle, in denen KEINE Regel passen darf (dann erklärt die KI). Kein Satz darf die Lösung verraten.
 *
 *   npx tsx tests/einheit/fehler-diagnose.ts
 */
import assert from "node:assert/strict";
import { fehlerDiagnose, teilergebnisse, type DiagnoseArt, type DiagnoseEingabe } from "@/lib/fehler-diagnose";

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

const faelle: [string, DiagnoseEingabe, DiagnoseArt | null][] = [
  // Zahlen
  ["leer", { deine: "  ", richtig: "63" }, "leer"],
  ["Vorzeichen", { deine: "-63", richtig: "63" }, "vorzeichen"],
  ["Vorzeichen mit Komma", { deine: "2,5", richtig: "-2,5" }, "vorzeichen"],
  ["Vorzeichen mit Einheit", { deine: "-12,5", richtig: "12,5 cm²" }, "vorzeichen"],
  ["Faktor 10 zu groß", { deine: "630", richtig: "63" }, "zehnerpotenz"],
  ["Faktor 100 zu klein", { deine: "0,35", richtig: "35" }, "zehnerpotenz"],
  ["Faktor 1000 (Einheit)", { deine: "2500", richtig: "2,5 kg" }, "zehnerpotenz"],
  ["Kehrwert", { deine: "4", richtig: "0,25" }, "kehrwert"],
  ["Kehrwert als Bruch", { deine: "3/2", richtig: "2/3" }, "kehrwert"],
  ["doppelt", { deine: "48", richtig: "24" }, "halb_doppelt"],
  ["halb", { deine: "12", richtig: "24" }, "halb_doppelt"],
  ["Ziffern vertauscht", { deine: "36", richtig: "63" }, "ziffern"],
  ["Ziffern vertauscht (nicht nebeneinander)", { deine: "251", richtig: "152" }, "ziffern"],
  ["gerundet (falsche Stelle)", { deine: "3,15", richtig: "3,14", stellen: 2 }, "runden"],
  ["zu wenige Stellen", { deine: "3,1", richtig: "3,14", stellen: 2 }, "runden"],
  ["ohne Stellen: knapp daneben", { deine: "9,81", richtig: "9,8", }, "runden"],
  ["Zwischenergebnis (Formel)", { deine: "60", richtig: "63", formel: "a*b+3", werte: { a: 12, b: 5 }, stellen: 0 }, "teilergebnis"],
  ["Zwischenergebnis in Wurzel", { deine: "25", richtig: "5", formel: "sqrt(a^2+b^2)", werte: { a: 3, b: 4 }, stellen: 0 }, "teilergebnis"],
  ["kein Zwischenergebnis: b+3", { deine: "8", richtig: "63", formel: "a*b+3", werte: { a: 12, b: 5 }, stellen: 0 }, null],
  ["ganz anderes Ergebnis", { deine: "17", richtig: "63", formel: "a*b+3", werte: { a: 12, b: 5 }, stellen: 0 }, null],
  ["um eins daneben (ganze Zahlen)", { deine: "62", richtig: "63" }, null],
  // Text
  // (antwortStimmt ist Groß/klein egal – die Regel greift dort, wo streng verglichen wird)
  ["Groß/klein", { deine: "wien", richtig: "Wien" }, "gross_klein"],
  ["Groß/klein in Wörtern", { deine: "New york", richtig: "New York" }, "gross_klein"],
  ["Umlaut ae", { deine: "Wuerfel", richtig: "Würfel" }, "umlaut"],
  ["Umlaut fehlt", { deine: "Wurfel", richtig: "Würfel" }, "umlaut"],
  ["ss statt ß", { deine: "Strasse", richtig: "Straße" }, "umlaut"],
  ["Akzent", { deine: "esta", richtig: "está" }, "akzent"],
  ["Artikel", { deine: "la libro", richtig: "el libro" }, "artikel"],
  ["Buchstaben vertauscht", { deine: "Wein", richtig: "Wien" }, "buchstaben_vertauscht"],
  ["ein Tippfehler", { deine: "Photosyntese", richtig: "Photosynthese" }, "tippfehler"],
  ["zwei Tippfehler", { deine: "Mitokondrin", richtig: "Mitochondrien" }, null], // drei Buchstaben anders: keine Regel
  ["zwei Tippfehler (2)", { deine: "Chlorofil", richtig: "Chlorophyll" }, null],
  ["zwei Tippfehler (3)", { deine: "Zelkern", richtig: "Zellkernn" }, "tippfehler"],
  ["Endung", { deine: "hablo", richtig: "hablas" }, "endung"],
  ["mehrere Antworten: nächste nehmen", { deine: "Wein", richtig: ["Graz", "Wien"] }, "buchstaben_vertauscht"],
  ["Vokabel mit Komma-Liste: nächste Bedeutung", { deine: "hund", richtig: "dog, hound" }, "tippfehler"],
  ["Vokabel mit Komma-Liste: ganz anders", { deine: "cat", richtig: "dog, hound" }, null],
  ["ganz anderes Wort", { deine: "Salzburg", richtig: "Wien" }, null],
  // binomische Formeln
  ["Mischglied fehlt", { deine: "a^2+b^2", richtig: "a^2+2ab+b^2" }, "mischglied"],
  ["Mischglied fehlt (²)", { deine: "x² + 9", richtig: "x² + 6x + 9" }, null], // 6x hat nur einen Buchstaben – nicht sicher erkennbar
  ["Mischglied fehlt (2 Buchstaben, andere Reihenfolge)", { deine: "4x^2 + 9y^2", richtig: "4x² + 12xy + 9y²" }, "mischglied"],
  ["Mischglied-Vorzeichen", { deine: "a^2+2ab+b^2", richtig: "a² − 2·a·b + b²" }, "mischglied_vorzeichen"],
  ["Mischglied da, aber Quadrat falsch", { deine: "a^2+2ab+2b^2", richtig: "a^2+2ab+b^2" }, null],
];

for (const [name, eingabe, art] of faelle) {
  pruefe(name, () => {
    const d = fehlerDiagnose(eingabe);
    assert.equal(d?.art ?? null, art, `${name}: erwartet ${art}, bekommen ${d?.art} (${d?.text})`);
    if (d) {
      assert.ok(d.text.length > 10 && d.text.length < 200, `${name}: Satz zu lang/kurz`);
      // die Lösung darf nicht im Satz stehen
      for (const r of Array.isArray(eingabe.richtig) ? eingabe.richtig : [eingabe.richtig]) {
        if (r.trim().length >= 2) assert.ok(!d.text.toLowerCase().includes(r.trim().toLowerCase()), `${name}: Satz verrät die Lösung „${r}“`);
      }
    }
  });
}

pruefe("Zwischenergebnisse von a*b+3", () => assert.deepEqual(teilergebnisse("a*b+3", { a: 12, b: 5 }), [60]));
pruefe("Zwischenergebnisse von (a+b)*c", () => assert.deepEqual(teilergebnisse("(a+b)*c", { a: 1, b: 2, c: 5 }).sort(), [3]));
pruefe("Zwischenergebnisse: kaputte Formel", () => assert.deepEqual(teilergebnisse("a*(b", { a: 1, b: 2 }), []));
pruefe("Zehnerpotenz-Satz nennt Faktor", () => assert.match(fehlerDiagnose({ deine: "6300", richtig: "63" })!.text, /100-mal zu groß/));

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Fehler-Diagnose: ${anzahl} Prüfungen ok.`);

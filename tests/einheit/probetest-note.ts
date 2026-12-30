/**
 * Probetests (inhalte/mathematik/<thema>/probetest/index.html): Text, Note und Lösungsansicht nutzen EINE Regel
 * (Mindestpunkte aus den Grenzen 87,5 / 75 / 62,5 / 50 %, ohne Rundung der Prozente). Der Test liest die Regel aus dem HTML.
 *
 *   npx tsx tests/einheit/probetest-note.ts
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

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

const wurzel = path.join(process.cwd(), "inhalte", "mathematik");
for (const thema of readdirSync(wurzel)) {
  let html: string;
  try {
    html = readFileSync(path.join(wurzel, thema, "probetest", "index.html"), "utf8");
  } catch {
    continue;
  }
  if (!html.includes("GRENZEN")) continue;
  const n = (html.match(/class="panel aufgabe" id="t\d+"/g) ?? []).length;
  const grenzen = JSON.parse(/const GRENZEN = (\[[^\]]+\])/.exec(html)![1]) as number[];
  const min = grenzen.map((g) => Math.ceil(g * n - 1e-9));
  const noteAus = (p: number) => {
    const i = min.findIndex((m) => p >= m);
    return i < 0 ? 5 : i + 1;
  };
  pruefe(`${thema}: Aufgabenzahl gefunden`, () => assert.ok(n > 0));
  pruefe(`${thema}: Text und Note nutzen dieselbe Tabelle (kein festes „ab 88 %“, kein Vergleich mit Anteil)`, () => {
    assert.ok(!html.includes("ab 88 %") && !html.includes("anteil >="));
    assert.ok(html.includes('id="schluessel"') && html.includes("noteAus(punkte)"));
  });
  if (n === 8) {
    // 8 gleichwertige Aufgaben: 7 Punkte = 87,5 % → Note 1; 6 = 75 % → 2; 5 = 62,5 % → 3; 4 = 50 % → 4
    const soll = [5, 5, 5, 5, 4, 3, 2, 1, 1];
    for (let p = 0; p <= 8; p++) {
      pruefe(`${thema}: ${p} von 8 → Note ${soll[p]}`, () => assert.equal(noteAus(p), soll[p]));
    }
  }
  pruefe(`${thema}: Note nie schlechter bei mehr Punkten`, () => {
    for (let p = 1; p <= n; p++) assert.ok(noteAus(p) <= noteAus(p - 1));
  });
}

if (fehler) {
  console.error(`${fehler} von ${anzahl} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`probetest-note: ${anzahl} Prüfungen ok`);

/**
 * „Dranbleiben“ auf „Heute“ – reine Regeln ohne Datenbank:
 *   lib/zeit-plan.ts planBauen (zeit_plan) und lib/wochenziel.ts wochenStand (wochenziel)
 *
 *   npx tsx tests/einheit/dranbleiben-heute.ts
 */
import assert from "node:assert/strict";
import { planBauen, type Baustein, type Bausteine } from "@/lib/zeit-plan";
import { montagVon, wochenStand } from "@/lib/wochenziel";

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

const b = (art: Baustein["art"], fach: string, href: string): Baustein => ({ art, fach, titel: "T", href });
const alle: Bausteine = {
  fehler: b("fehler", "Englisch", "/f"),
  wiederholen: b("vokabeln", "Englisch", "/v"),
  lesen: b("lesen", "Geschichte", "/l"),
  lesen2: b("lesen", "Biologie", "/l2"),
  quiz: b("quiz", "Geschichte", "/q"),
};
const summe = (p: { minuten: number }[]) => p.reduce((s, x) => s + x.minuten, 0);

pruefe("25 Min: 4 Schritte wie in der Skizze (2 + 8 + 10 + 5)", () => {
  const p = planBauen(alle, 25);
  assert.deepEqual(p.map((x) => [x.art, x.minuten]), [["fehler", 2], ["vokabeln", 8], ["lesen", 10], ["quiz", 5]]);
});
pruefe("10 Min: 3 Schritte, Abschluss fällt weg, genau 10 Minuten", () => {
  const p = planBauen(alle, 10);
  assert.equal(p.length, 3);
  assert.equal(summe(p), 10);
  assert.ok(!p.some((x) => x.art === "quiz"));
});
pruefe("60 Min: 5 Schritte, zwei Lernseiten nicht nebeneinander, genau 60 Minuten", () => {
  const p = planBauen(alle, 60);
  assert.equal(p.length, 5);
  assert.equal(summe(p), 60);
  for (let i = 1; i < p.length; i++) assert.ok(!(p[i].tun === "lesen" && p[i - 1].tun === "lesen"));
});
pruefe("fehlende Bausteine: Rest geht an die Lernseite", () => {
  const p = planBauen({ ...alle, fehler: null, wiederholen: null }, 25);
  assert.deepEqual(p.map((x) => [x.art, x.minuten]), [["lesen", 20], ["quiz", 5]]);
});
pruefe("weniger als 2 Bausteine → kein Plan", () => assert.deepEqual(planBauen({ fehler: null, wiederholen: null, lesen: alle.lesen, lesen2: null, quiz: null }, 25), []));

const tage = (...t: string[]) => new Set(t);
// 2026-12-14 ist ein Montag
pruefe("Montag ist Wochenanfang", () => {
  assert.equal(montagVon("2026-12-14"), "2026-12-14");
  assert.equal(montagVon("2026-12-20"), "2026-12-14");
});
pruefe("Mittwoch, 2 Lerntage: 2 von 5, Ausweichtag frei", () => {
  const w = wochenStand(tage("2026-12-14", "2026-12-16", "2026-12-10"), "2026-12-16", 5);
  assert.equal(w.gelernt, 2);
  assert.equal(w.joker, "frei");
  assert.equal(w.erreicht, false);
  assert.equal(w.knapp, false);
});
pruefe("Samstag, 3 Lerntage (heute dabei): Ziel 5 geht nur mit Ausweichtag", () => {
  const w = wochenStand(tage("2026-12-14", "2026-12-15", "2026-12-19"), "2026-12-19", 5);
  assert.equal(w.joker, "eingesetzt");
  assert.equal(w.erreicht, false);
});
pruefe("Sonntag, 4 von 5 gelernt: erreicht mit Ausweichtag", () => {
  const w = wochenStand(tage("2026-12-14", "2026-12-15", "2026-12-16", "2026-12-20"), "2026-12-20", 5);
  assert.equal(w.erreicht, true);
  assert.equal(w.joker, "eingesetzt");
});
pruefe("Sonntag, 4 gelernt, Ziel 4: erreicht ohne Ausweichtag", () => {
  const w = wochenStand(tage("2026-12-14", "2026-12-15", "2026-12-16", "2026-12-20"), "2026-12-20", 4);
  assert.equal(w.erreicht, true);
  assert.equal(w.joker, "frei");
});
pruefe("Samstag, 1 Lerntag, Ziel 5: auch mit Ausweichtag nicht mehr – knapp, ohne Druck", () => {
  const w = wochenStand(tage("2026-12-14"), "2026-12-19", 5);
  assert.equal(w.knapp, true);
  assert.equal(w.erreicht, false);
});

console.log(fehler ? `${fehler} von ${anzahl} Prüfungen fehlgeschlagen` : `✓ alle ${anzahl} Prüfungen bestanden`);
if (fehler) process.exit(1);

/**
 * Ausbau interaktives Lernen auf „Heute“ – reine Regeln ohne Datenbank:
 *   lib/heute-gestern.ts gesternZeile (heute_gestern) und lib/dranbleiben-rechnen.ts verpassteVerteilen/tageListe (plan_anpassen)
 *
 *   npx tsx tests/einheit/heute-interaktiv.ts
 */
import assert from "node:assert/strict";
import { HEUTE_INTERAKTIV } from "@/app/heute-interaktiv-texte";
import { tageListe, verpassteVerteilen, type PlanTag } from "@/lib/dranbleiben-rechnen";
import { gesternZeile, minutenFuer, type GesternEingabe } from "@/lib/heute-gestern";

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

const T = HEUTE_INTERAKTIV.de.gestern;
const datum = (tag: string) => tag.split("-").reverse().slice(0, 2).map(Number).join(".") + ".";
const basis: GesternEingabe = { heute: "2026-12-14", wer: "u1", versuch: null, fehler: null, seite: null, planHeute: null, training: false };
const z = (e: Partial<GesternEingabe>) => gesternZeile({ ...basis, ...e }, T, datum);
// alle Varianten durchprobieren (wer ändert die Wahl)
const alle = (e: Partial<GesternEingabe>) => Array.from({ length: 12 }, (_, i) => gesternZeile({ ...basis, ...e, wer: `u${i}` }, T, datum)!);

pruefe("nichts da → null (alte Begrüßung)", () => assert.equal(z({}), null));
pruefe("zu alt (über 30 Tage) → null", () => assert.equal(z({ seite: { bereich: "Erweitern", thema: "Brüche", href: "/m/b/e", tag: "2026-10-01" } }), null));

pruefe("gestern 6 von 8, 2 offen → Zahl, Minuten, Knopf ins Fehlerheft", () => {
  for (const r of alle({ versuch: { setId: 5, titel: "Brüche", fach: "mathematik", richtig: 6, gesamt: 8, tag: "2026-12-13", offen: 2 } })) {
    assert.match(r.text, /Gestern/);
    assert.match(r.text, /6 von 8/);
    assert.match(r.text, /etwa 3 Minuten/);
    assert.equal(r.gruss, null);
    assert.deepEqual(r.knopf, { href: "/uebungen/fehlerheft?fach=mathematik", text: "Die 2 offenen üben" });
  }
});
pruefe("mehrere Satz-Varianten", () => {
  const texte = new Set(alle({ versuch: { setId: 5, titel: "Brüche", fach: "m", richtig: 6, gesamt: 8, tag: "2026-12-13", offen: 2 } }).map((r) => r.text));
  assert.ok(texte.size >= 2, `nur ${texte.size} Variante(n)`);
});
pruefe("Variante bleibt den Tag über gleich", () => {
  const e = { versuch: { setId: 5, titel: "Brüche", fach: "m", richtig: 6, gesamt: 8, tag: "2026-12-13", offen: 2 } };
  assert.equal(z(e)!.text, z(e)!.text);
});
pruefe("schlechtes Ergebnis → keine Zahl (nichts Peinliches)", () => {
  for (const r of alle({ versuch: { setId: 5, titel: "Brüche", fach: "m", richtig: 2, gesamt: 8, tag: "2026-12-13", offen: 6 } })) {
    assert.doesNotMatch(r.text, /2 von 8/);
    assert.match(r.text, /6/);
  }
});
pruefe("mit Fehler-Training → Knopf ins Training", () => {
  const r = z({ training: true, versuch: { setId: 5, titel: "Brüche", fach: "mathematik", richtig: 7, gesamt: 8, tag: "2026-12-13", offen: 1 } })!;
  assert.equal(r.knopf?.href, "/uebungen/fehlerheft/training?fach=mathematik");
  assert.equal(r.knopf?.text, "Die offene üben");
});
pruefe("alles richtig + Lernplan heute → Lernplan-Knopf", () => {
  const r = z({ versuch: { setId: 5, titel: "Brüche", fach: "m", richtig: 8, gesamt: 8, tag: "2026-12-13", offen: 0 }, planHeute: { titel: "Kürzen", href: "/m/b/k", mehr: 1 } })!;
  assert.match(r.text, /8 von 8/);
  assert.match(r.text, /Heute im Lernplan: Kürzen und 1 mehr/);
  assert.equal(r.knopf?.href, "/m/b/k");
});
pruefe("Pause (5 Tage) → eigener Gruß, „Zuletzt am Mittwoch“, keine Tageszahl", () => {
  for (const r of alle({ seite: { bereich: "Erweitern", thema: "Brüche", href: "/m/b/e", tag: "2026-12-09" } })) {
    assert.ok(T.pauseGruss.includes(r.gruss!));
    assert.match(r.text, /Zuletzt am Mittwoch/);
    assert.doesNotMatch(r.text, /Tage/);
    assert.equal(r.knopf?.href, "/m/b/e");
  }
});
pruefe("Pause über eine Woche → Datum", () => assert.match(z({ seite: { bereich: "Erweitern", thema: "Brüche", href: "/x", tag: "2026-11-30" } })!.text, /Zuletzt am 30\.11\./));
pruefe("am selben Tag gewinnt die Übung vor dem Lesen", () => {
  const r = z({ seite: { bereich: "Erweitern", thema: "Brüche", href: "/x", tag: "2026-12-13" }, fehler: { titel: "Brüche · Kürzen", fach: "m", offen: 3, tag: "2026-12-13" } })!;
  assert.equal(r.art, "fehler");
});
pruefe("jüngere Seite schlägt ältere Übung", () => assert.equal(z({ seite: { bereich: "E", thema: "B", href: "/x", tag: "2026-12-14" }, fehler: { titel: "B", fach: "m", offen: 3, tag: "2026-12-12" } })!.art, "seite"));
pruefe("nur Lernplan → Zeile zum Lernplan", () => assert.equal(z({ planHeute: { titel: "Kürzen", href: "/k", mehr: 0 } })!.text, "Heute im Lernplan: Kürzen."));
pruefe("Minuten: mindestens 1, 1,5 pro Aufgabe aufgerundet", () => assert.deepEqual([1, 2, 3, 7].map(minutenFuer), [2, 3, 5, 11]));
pruefe("englisch", () => assert.match(gesternZeile({ ...basis, versuch: { setId: 5, titel: "Fractions", fach: "m", richtig: 6, gesamt: 8, tag: "2026-12-13", offen: 2 } }, HEUTE_INTERAKTIV.en.gestern, datum)!.text, /Yesterday.*6 of 8/));

/* ------------------------------ plan_anpassen ------------------------------ */
const p = (id: string) => ({ id, titel: id, unter: "Thema", href: `/${id}` });
const tag = (datum: string, punkte: string[], erledigt = false): PlanTag => ({ datum, punkte: punkte.map(p), wiederholen: punkte.length === 0, erledigt });
// Prüfung Fr 18.12.; heute Mo 14.12.; Sa 12. und So 13. ausgelassen
const plan = [tag("2026-12-11", ["a"], true), tag("2026-12-12", ["b"]), tag("2026-12-13", ["c"]), tag("2026-12-14", ["d"]), tag("2026-12-15", []), tag("2026-12-16", ["e"]), tag("2026-12-17", [])];
const L = HEUTE_INTERAKTIV.de.plan.liste;

pruefe("verteilt ausgelassene Themen auf die nächsten Tage (leere zuerst), Wiederholungstag bleibt", () => {
  const r = verpassteVerteilen(plan, "2026-12-14")!;
  assert.ok(r);
  const nach = Object.fromEntries(r.tage.map((t) => [t.datum, t.punkte.map((x) => x.id).join(",")]));
  assert.equal(nach["2026-12-12"], "");
  assert.equal(nach["2026-12-13"], "");
  assert.equal(nach["2026-12-15"], "b");
  assert.equal(nach["2026-12-14"], "d,c");
  assert.equal(nach["2026-12-17"], "", "Wiederholungstag bleibt frei");
  assert.deepEqual(r.anpassung.von, ["2026-12-12", "2026-12-13"]);
  assert.deepEqual(r.anpassung.nach, ["2026-12-14", "2026-12-15"]);
  assert.equal(r.anpassung.anzahl, 2);
  assert.equal(r.anpassung.eng, false);
  assert.deepEqual(r.tage.find((t) => t.datum === "2026-12-12")!.verschobenNach, ["2026-12-15"]);
  assert.deepEqual(r.anpassung.vorher, plan, "vorher = Plan vor der Verteilung (für Rückgängig)");
  assert.equal(plan[1].punkte.length, 1, "Eingabe bleibt unverändert");
});
pruefe("idempotent: zweiter Aufruf ändert nichts", () => {
  const r = verpassteVerteilen(plan, "2026-12-14")!;
  assert.equal(verpassteVerteilen(r.tage, "2026-12-14"), null);
});
pruefe("abgehakte und behaltene Tage werden nicht verteilt", () => {
  assert.equal(verpassteVerteilen(plan, "2026-12-14", ["2026-12-12", "2026-12-13"]), null);
  assert.equal(verpassteVerteilen(plan, "2026-12-12"), null, "heute selbst ist nicht ausgelassen");
});
pruefe("zu wenig Tage → eng (2 Themen an einem Tag)", () => {
  const knapp = [tag("2026-12-12", ["a", "b"]), tag("2026-12-13", ["c"]), tag("2026-12-14", ["d"]), tag("2026-12-15", [])];
  const r = verpassteVerteilen(knapp, "2026-12-14")!;
  assert.equal(r.anpassung.eng, true);
  assert.equal(r.anpassung.wiederholungstag, false);
  assert.equal(r.tage.find((t) => t.datum === "2026-12-14")!.punkte.length, 4);
});
pruefe("nur noch der Wiederholungstag → dorthin, ehrlicher Hinweis", () => {
  const r = verpassteVerteilen([tag("2026-12-13", ["a"]), tag("2026-12-14", [])], "2026-12-14")!;
  assert.equal(r.anpassung.wiederholungstag, true);
  assert.equal(r.anpassung.eng, true);
  assert.equal(r.tage[1].punkte[0].id, "a");
});
pruefe("Prüfung vorbei → nichts", () => assert.equal(verpassteVerteilen([tag("2026-12-12", ["a"]), tag("2026-12-13", [])], "2026-12-14"), null));
pruefe("Tage als Liste", () => {
  assert.equal(tageListe(["2026-12-16", "2026-12-17"], "2026-12-14", L), "Mi und Do");
  assert.equal(tageListe(["2026-12-14", "2026-12-15"], "2026-12-14", L), "heute und morgen");
  assert.equal(tageListe(["2026-12-16", "2026-12-17", "2026-12-18"], "2026-12-14", L), "Mi, Do und Fr");
  assert.equal(tageListe(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-21"], "2026-12-14", L), "Mi bis Mo");
});

console.log(fehler ? `${fehler} von ${anzahl} Prüfungen fehlgeschlagen` : `✓ alle ${anzahl} Prüfungen bestanden`);
if (fehler) process.exit(1);

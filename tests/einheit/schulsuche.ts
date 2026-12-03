/**
 * Schulsuche im Speicher (lib/schulsuche.ts): Normalisierung, Passarten, Synonyme, Wiener Bezirke, Laufzeit.
 *
 *   npx tsx tests/einheit/schulsuche.ts
 *
 * Ohne Datenbank: alle Schulen sind erfunden.
 */
import assert from "node:assert/strict";
import { schulenFinden, suchIndex, suchNormal, wienBezirk, wienPlzAusGemeinde, type SuchSchule } from "@/lib/schulsuche";

/** Schule mit Vorgaben; bezirk für Wien so gefüllt, wie es der Aufrufer tun soll */
function schule(id: number, teil: Partial<SuchSchule> & { name: string }): SuchSchule {
  const s: SuchSchule = {
    id,
    ort: "Graz",
    plz: "8010",
    strasse: "Hauptplatz 1",
    bundesland: "Steiermark",
    skz: null,
    kurzId: null,
    schultyp: "AHS",
    schulart: "Gymnasium",
    rang: 2,
    ...teil,
  };
  const b = wienBezirk(s.plz);
  if (b && s.bezirk === undefined) s.bezirk = `${b.nummer}. Bezirk ${b.name}`;
  return s;
}

const SCHULEN: SuchSchule[] = [
  schule(1, { name: "Privatgymnasium Sacré-Cœur Wien", ort: "Wien", plz: "1030", strasse: "Rennweg 31", bundesland: "Wien" }),
  schule(2, { name: "Mittelschule Müller", ort: "Linz", plz: "4020", bundesland: "Oberösterreich", schulart: "Mittelschule", schultyp: "MS" }),
  schule(3, { name: "BORG St. Pölten", ort: "St. Pölten", plz: "3100", bundesland: "Niederösterreich", skz: "302036" }),
  schule(4, { name: "GRG 18 Schopenhauer", ort: "Wien", plz: "1180", strasse: "Schopenhauerstraße 49", bundesland: "Wien", kurzId: "S-AB12CD" }),
  schule(5, { name: "BRG 19 Krottenbach", ort: "Wien", plz: "1190", strasse: "Krottenbachstraße 11", bundesland: "Wien" }),
  schule(6, { name: "Handelsakademie Villach", ort: "Villach", plz: "9500", bundesland: "Kärnten", schulart: "Handelsakademie", schultyp: "BHS" }),
  schule(7, { name: "Europagymnasium Klagenfurt", ort: "Klagenfurt am Wörthersee", plz: "9020", bundesland: "Kärnten" }),
  schule(8, { name: "Bundesgymnasium Gänserndorf", ort: "Gänserndorf", plz: "2230", bundesland: "Niederösterreich" }),
  schule(9, { name: "HTL Mödling", ort: "Mödling", plz: "2340", bundesland: "Niederösterreich", schulart: "Höhere Technische Lehranstalt", schultyp: "BHS" }),
  schule(10, { name: "Gymnasuim Tippfehlerhausen", ort: "Irgendwo", plz: "5020", bundesland: "Salzburg" }),
];
const index = suchIndex(SCHULEN);
const ids = (q: string, grenze = 20) => schulenFinden(index, q, grenze).map((s) => s.id);
const findet = (q: string, id: number) => assert.ok(ids(q).includes(id), `„${q}“ sollte Schule ${id} finden, fand ${ids(q).join(",")}`);
const zuerst = (q: string, id: number) => assert.equal(ids(q)[0], id, `„${q}“: Schule ${id} sollte vorne sein, fand ${ids(q).join(",")}`);

// 1. Normalisierung
assert.equal(suchNormal("Sacré-Cœur"), suchNormal("sacre coeur"));
assert.equal(suchNormal("SACRÉ CŒUR"), "sacre cour");
assert.equal(suchNormal("Müller"), suchNormal("Mueller"));
assert.equal(suchNormal("Müller"), suchNormal("Muller"));
assert.equal(suchNormal("St. Pölten"), "sankt polten");
assert.equal(suchNormal("St Pölten"), suchNormal("Sankt Pölten"));
assert.equal(suchNormal("Schopenhauerstr. 49"), suchNormal("Schopenhauerstraße 49"));
assert.equal(suchNormal("Haupt Str."), "haupt strasse");
assert.equal(suchNormal("  A/B (c), d'e  "), "a b c d e");
assert.equal(suchNormal("Straße"), "strasse");

// 2. Sonderzeichen, Umlaute, Sankt, Straße
for (const q of ["sacre coeur", "Sacre-Coeur", "SACRÉ CŒUR", "sacré cœur wien"]) zuerst(q, 1);
for (const q of ["mueller", "muller", "Müller"]) zuerst(q, 2);
for (const q of ["st polten", "Sankt Pölten", "St. Pölten", "st.pölten"]) zuerst(q, 3);
for (const q of ["schopenhauerstr", "Schopenhauerstraße 49", "schopenhauer", "Schopenhauerstr. 49"]) zuerst(q, 4);

// 3. Wien: PLZ, Bezirksnummer, Bezirksname
for (const q of ["1180", "wien 18", "18. bezirk", "währing", "Wien Währing", "1180 Wien"]) zuerst(q, 4);
assert.ok(!ids("wien 18").includes(5), "„wien 18“ darf den 19. Bezirk nicht finden");
assert.ok(!ids("18").includes(5), "Zahl 18 findet nicht 19");
assert.deepEqual(ids("19"), [5]);
assert.ok(ids("11").every((i) => [4, 5].includes(i)), "PLZ-Anfang 11 → 1180, 1190");

// 4. Tippfehler
findet("gymnasuim", 7);
findet("gymnasuim", 8);
zuerst("gymnasuim", 10); // exakt geschrieben schlägt Tippfehler
zuerst("klagenfrut", 7);
zuerst("Sacre Ceur", 1);
zuerst("europagymn", 7); // halb getippt (Präfix)
zuerst("europagymnsa", 7); // halb getippt mit Tippfehler
assert.deepEqual(ids("1181"), [], "Zahlen nie fehlertolerant");
assert.deepEqual(ids("3020"), [], "PLZ nicht fehlertolerant");

// 5. Exakte Treffer vor Tippfehlertreffern
{
  const r = ids("gymnasium");
  assert.ok(r.indexOf(10) > r.indexOf(7) && r.indexOf(10) > r.indexOf(8), `Tippfehler „Gymnasuim“ hinten: ${r}`);
}

// 6. Abkürzungen / Synonyme
zuerst("hak villach", 6);
zuerst("handelsakademie villach", 6);
findet("brg", 8); // Bundesgymnasium über Synonym
zuerst("brg", 5); // „BRG“ wörtlich vor Synonym
findet("gymnasium wien", 5);
findet("ms linz", 2);
findet("nms müller", 2);
findet("htl mödling", 9);
findet("höhere technische lehranstalt", 9);
zuerst("hoehere technische lehranstalt mödling", 9);
assert.deepEqual(ids("hak graz"), []);

// 7. Schulkennzahl nur exakt, Kurz-ID ohne/mit „S-“, Groß/klein egal
assert.deepEqual(ids("302036"), [3]);
assert.deepEqual(ids("30203"), [], "Schulkennzahl nur exakt");
for (const q of ["ab12cd", "AB12CD", "S-AB12CD", "s-ab12cd"]) assert.deepEqual(ids(q), [4], q);
assert.deepEqual(ids("ab12c"), [], "Kurz-ID nur exakt");

// 8. UND-Verknüpfung, leer, zu kurz, Grenze
assert.deepEqual(ids("müller graz"), []);
assert.deepEqual(ids(""), []);
assert.deepEqual(ids("  "), []);
assert.deepEqual(ids("a"), []);
assert.deepEqual(ids("-."), []);
assert.equal(schulenFinden(index, "wien", 2).length, 2);
assert.equal(schulenFinden(index, "wien", 0).length, 0);

// 9. Gleichstand: rang, dann Name
{
  const gleich = suchIndex([
    schule(1, { name: "Zeta Schule", ort: "Spittal", rang: 2 }),
    schule(2, { name: "Beta Schule", ort: "Spittal", rang: 1 }),
    schule(3, { name: "Alpha Schule", ort: "Spittal", rang: 2 }),
    schule(4, { name: "Ärzteschule", ort: "Spittal", rang: 2 }),
  ]);
  assert.deepEqual(
    schulenFinden(gleich, "spittal", 10).map((s) => s.id),
    [2, 3, 4, 1],
  );
}

// 10. Wien-Hilfen
assert.deepEqual(wienBezirk("1180"), { nummer: 18, name: "Währing" });
assert.deepEqual(wienBezirk("1010"), { nummer: 1, name: "Innere Stadt" });
assert.deepEqual(wienBezirk("1230"), { nummer: 23, name: "Liesing" });
assert.equal(wienBezirk("1240"), null);
assert.equal(wienBezirk("1000"), null);
assert.equal(wienBezirk("1181"), null);
assert.equal(wienBezirk("8010"), null);
assert.equal(wienPlzAusGemeinde("91801"), "1180");
assert.equal(wienPlzAusGemeinde("90101"), "1010");
assert.equal(wienPlzAusGemeinde("92301"), "1230");
assert.equal(wienPlzAusGemeinde("92401"), null);
assert.equal(wienPlzAusGemeinde("91802"), null);
assert.equal(wienPlzAusGemeinde("31801"), null);

// 11. Laufzeit mit 3.000 erfundenen Schulen
{
  const orte = ["Graz", "Linz", "Salzburg", "Innsbruck", "Klagenfurt", "Villach", "Wels", "St. Pölten", "Dornbirn", "Wien"];
  const arten = ["Gymnasium", "Mittelschule", "Handelsakademie", "Höhere Technische Lehranstalt", "Realgymnasium"];
  const silben = ["ber", "gen", "wald", "hof", "feld", "dorf", "kirch", "stein", "au", "bach", "brunn", "heim"];
  const viele: SuchSchule[] = [];
  for (let i = 0; i < 3000; i++) {
    const wort = silben[i % 12] + silben[(i * 7) % 12] + silben[(i * 13) % 11];
    const ort = orte[i % orte.length];
    viele.push(
      schule(i + 1, {
        name: `${arten[i % arten.length]} ${wort} ${i}`,
        ort,
        plz: ort === "Wien" ? `1${String((i % 23) + 1).padStart(2, "0")}0` : String(2000 + (i % 7000)),
        strasse: `${wort[0].toUpperCase()}${wort.slice(1)}straße ${i % 90}`,
        bundesland: "Irgendwo",
        skz: String(100000 + i),
        kurzId: `S-${(i * 7919).toString(36).toUpperCase().padStart(6, "0")}`,
        schulart: arten[i % arten.length],
        rang: i % 3,
      }),
    );
  }
  const vi = suchIndex(viele);
  const anfragen = ["gymnasium graz", "hak wien 18", "berwaldhof", "mittelschuel linz", "klagenfrut", "1180", "st polten realgymnasium", "höhere technische lehranstalt", "ab", "heimbachstr 12"];
  schulenFinden(vi, "aufwärmen", 10);
  const start = performance.now();
  let runden = 0;
  for (let r = 0; r < 5; r++) for (const q of anfragen) {
    schulenFinden(vi, q, 10);
    runden++;
  }
  const schnitt = (performance.now() - start) / runden;
  console.log(`Laufzeit: ${schnitt.toFixed(2)} ms pro Suche (3.000 Schulen)`);
  assert.ok(schnitt < 20, `zu langsam: ${schnitt.toFixed(1)} ms`);
  assert.ok(schulenFinden(vi, "gymnasium graz", 10).length === 10);
}

console.log("ok");

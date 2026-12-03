/**
 * BEV-Adressregister (lib/bev-adressen.ts): Koordinaten (Referenz pyproj, „MGI to WGS 84 (3)“), Geometrie, Namensnennung,
 * Download-Kandidaten, CSV, ZIP-Lesen (deflate/stored, Unterordner, BOM, CRLF) und die Zuordnung Schule → Adresse.
 *
 *   npx tsx tests/einheit/bev-adressen.ts
 *
 * Ohne Datenbank und ohne Netz: die ZIP-Dateien werden mit jszip im Temp-Ordner erzeugt.
 */
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import JSZip from "jszip";
import {
  adressenZuordnen,
  bevNamensnennung,
  bevZeile,
  bevZipKandidaten,
  gkZuWgs84,
  punktAusGeom,
  stichtagAusName,
  wgs84ZuGk,
  zipEintragZeilen,
  type GkEpsg,
  type SchulOrt,
} from "@/lib/bev-adressen";

// 1. Koordinaten: lon, lat, epsg, x, y (pyproj)
const REFERENZ: [number, number, GkEpsg, number, number][] = [
  [16.373118, 48.208493, 31256, 3046.0990772804503, 341121.92505895253],
  [16.373118, 48.208493, 31255, 225977.56900421515, 345594.28574546333],
  [16.373118, 48.208493, 31254, 448839.22545623546, 358793.8924674047],
  [11.3933, 47.2692, 31254, 80234.84455248709, 237248.12553076446],
  [11.3933, 47.2692, 31256, -373707.33501814876, 248549.82908440474],
  [9.7471, 47.5031, 31254, -44141.767960668454, 262878.97006224096], // Bregenz
  [15.4395, 47.0707, 31256, -67807.25405059676, 215007.33289412875], // Graz (pyproj-Pipeline mit genau diesem Helmert; die Vorgabe wählt hier eine andere Transformation)
  [14.3122, 46.6247, 31255, 75020.72988842611, 165509.71255688276], // Klagenfurt
  [16.5245, 47.8456, 31256, 14396.112680349317, 300787.876382974], // Eisenstadt
  [13.055, 47.8095, 31255, -20790.21823285331, 296806.0979719851], // Salzburg
];
for (const [lon, lat, epsg, x, y] of REFERENZ) {
  const gk = wgs84ZuGk(lon, lat, epsg);
  assert.ok(Math.abs(gk.x - x) <= 0.05 && Math.abs(gk.y - y) <= 0.05, `${lon},${lat} → ${epsg}: ${gk.x},${gk.y} statt ${x},${y}`);
  const zurueck = gkZuWgs84(gk.x, gk.y, epsg);
  assert.ok(Math.abs(zurueck.lon - lon) <= 1e-7 && Math.abs(zurueck.lat - lat) <= 1e-7, `hin und zurück ${lon},${lat}: ${zurueck.lon},${zurueck.lat}`);
  const ausRef = gkZuWgs84(x, y, epsg);
  assert.ok(Math.abs(ausRef.lon - lon) <= 1e-6 && Math.abs(ausRef.lat - lat) <= 1e-6, `Referenz zurück ${x},${y}`);
}

// 2. Geometrie
assert.deepEqual(punktAusGeom("POINT (16.37 48.21)"), { lon: 16.37, lat: 48.21 });
assert.deepEqual(punktAusGeom("POINT (48.21 16.37)"), { lon: 16.37, lat: 48.21 });
assert.deepEqual(punktAusGeom("point(9.75 47.5)"), { lon: 9.75, lat: 47.5 });
assert.equal(punktAusGeom("POINT (2.35 48.85)"), null);
assert.equal(punktAusGeom("POINT (0 0)"), null);
assert.equal(punktAusGeom("LINESTRING (16 48, 17 48)"), null);
assert.equal(punktAusGeom(""), null);
assert.equal(punktAusGeom("Unsinn"), null);

// 3. Namensnennung, Stichtag, Kandidaten
assert.equal(bevNamensnennung("2025-10-01"), "© Österreichisches Adressregister, Stichtagsdaten vom 01.10.2025");
assert.equal(bevNamensnennung("2024-04-01"), "© Österreichisches Adressregister, Stichtagsdaten vom 01.04.2024");
assert.equal(stichtagAusName("Adresse_Relationale_Tabellen_Stichtagsdaten_20241001.zip"), "2024-10-01");
assert.equal(
  stichtagAusName("https://data.bev.gv.at/download/Adressregister/Archiv_Adressregister/Adresse_Relationale_Tabellen_Stichtagsdaten_20250401.zip"),
  "2025-04-01",
);
assert.equal(stichtagAusName("/srv/daten/bev_20261001.zip"), "2026-10-01");
assert.equal(stichtagAusName("adressen.zip"), null);
assert.equal(stichtagAusName("x_20241399.zip"), null);

const k1 = bevZipKandidaten(new Date("2026-12-03"));
assert.equal(k1.length, 12);
assert.equal(k1[0].stichtag, "2026-10-01");
assert.equal(k1[0].url, "https://data.bev.gv.at/download/Adressregister/Adresse_Relationale_Tabellen_Stichtagsdaten_20261001.zip");
assert.equal(k1[1].stichtag, "2026-10-01");
assert.equal(k1[1].url, "https://data.bev.gv.at/download/Adressregister/Archiv_Adressregister/Adresse_Relationale_Tabellen_Stichtagsdaten_20261001.zip");
assert.deepEqual(
  [...new Set(k1.map((k) => k.stichtag))],
  ["2026-10-01", "2026-04-01", "2025-10-01", "2025-04-01", "2024-10-01", "2024-04-01"],
);
for (const k of k1) assert.equal(stichtagAusName(k.url), k.stichtag);
assert.equal(bevZipKandidaten(new Date("2026-10-05"))[0].stichtag, "2026-04-01");
assert.equal(bevZipKandidaten(new Date("2026-10-15"))[0].stichtag, "2026-10-01");
assert.equal(bevZipKandidaten(new Date("2026-03-01"))[0].stichtag, "2025-10-01");

// 4. CSV-Zeilen
assert.deepEqual(bevZeile("a;b;c"), ["a", "b", "c"]);
assert.deepEqual(bevZeile('"1";"Haupt""straße";;"";5'), ["1", 'Haupt"straße', "", "", "5"]);
assert.deepEqual(bevZeile('"a;b";"c"'), ["a;b", "c"]);
assert.deepEqual(bevZeile(";;"), ["", "", ""]);
assert.deepEqual(bevZeile('"x";'), ["x", ""]);

// 5. ZIP + Zuordnung
const ADR_KOPF =
  "ADRCD;GKZ;OKZ;PLZ;SKZ;ZAEHLSPRENGEL;HAUSNRTEXT;HAUSNRZAHL1;HAUSNRBUCHSTABE1;HAUSNRVERBINDUNG1;HAUSNRZAHL2;HAUSNRBUCHSTABE2;HAUSNRBEREICH;HNR_ADR_ZUSAMMEN;GNRADRESSE;HOFNAME;RW;HW;EPSG;QUELLADRESSE;BESTIMMUNGSART";
const STR_KOPF = "SKZ;STRASSENNAME;STRASSENNAMENZUSATZ;SZUSADRBEST;GKZ;ZUSTELLORT;ZUSTELLORT_ID";
const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;

/** Adresszeile wie im BEV (Text in Anführungszeichen, RW/HW/EPSG als Zahl) */
function adrZeile(o: { adrcd: number; gkz: string; plz: string; skz: string; hnr: string; hof?: string; rw: string; hw: string; epsg: number }): string {
  return [q(o.adrcd), q(o.gkz), q("00001"), q(o.plz), q(o.skz), q("001"), q(""), q(""), q(""), q(""), q(""), q(""), q(""), q(o.hnr), q("0"), q(o.hof ?? ""), o.rw, o.hw, String(o.epsg), q("ZR"), q("1")].join(";");
}
/** Punkt `dx` Meter östlich und `dy` Meter nördlich in GK M34 */
function m34(lon: number, lat: number, dx: number, dy: number) {
  const p = wgs84ZuGk(lon, lat, 31256);
  return { rw: (p.x + dx).toFixed(2), hw: (p.y + dy).toFixed(2), epsg: 31256 };
}

async function zipTeil() {
  const ordner = await mkdtemp(path.join(tmpdir(), "bev-test-"));
  try {
    // Schule A (Gemeinde 30101) mit Adressen 20 m und 80 m entfernt, näher noch eine Adresse in Gemeinde 30201 (ignorieren)
    // Schule B (30201): eine Hof-Adresse ohne Straße in 40 m; Schule C (30101): nichts in 150 m → ohne
    const A: SchulOrt = { skz: "301011", gkz: "30101", lon: 16.0, lat: 48.0 };
    const B: SchulOrt = { skz: "302011", gkz: "30201", lon: 16.1, lat: 48.1 };
    const C: SchulOrt = { skz: "301012", gkz: "30101", lon: 16.05, lat: 48.0 };
    const adressen = [
      adrZeile({ adrcd: 1, gkz: "30101", plz: "3100", skz: "100", hnr: "12", ...m34(A.lon, A.lat, 20, 0) }),
      adrZeile({ adrcd: 2, gkz: "30101", plz: "3101", skz: "101", hnr: "3a", ...m34(A.lon, A.lat, 0, 80) }),
      adrZeile({ adrcd: 3, gkz: "30201", plz: "3200", skz: "200", hnr: "1", ...m34(A.lon, A.lat, 5, 0) }),
      adrZeile({ adrcd: 4, gkz: "30101", plz: "3100", skz: "100", hnr: "99", rw: "#", hw: "#", epsg: 31256 }),
      adrZeile({ adrcd: 5, gkz: "30201", plz: "3201", skz: "", hnr: "7", hof: "Moarhof", ...m34(B.lon, B.lat, 0, -40) }),
      adrZeile({ adrcd: 6, gkz: "30101", plz: "3100", skz: "100", hnr: "50", ...m34(C.lon, C.lat, 200, 0) }),
      adrZeile({ adrcd: 7, gkz: "30101", plz: "3100", skz: "100", hnr: "51", rw: "", hw: "", epsg: 31256 }),
    ];
    const adresseCsv = "﻿" + [ADR_KOPF, ...adressen].join("\r\n") + "\r\n";
    const strasseCsv = [STR_KOPF, `${q(100)};${q("Haupt  straße")};${q("")};${q("0")};${q("30101")};${q("Ort")};${q("1")}`, `${q(101)};${q("Schul\"gasse")};;;${q("30101")};;`, `${q(200)};${q("Fremdweg")};;;${q("30201")};;`].join("\r\n");

    const zip = new JSZip();
    zip.file("Adresse_Relationale_Tabellen/ADRESSE.csv", adresseCsv);
    zip.file("Adresse_Relationale_Tabellen/STRASSE.csv", strasseCsv);
    zip.file("Adresse_Relationale_Tabellen/GEMEINDE.csv", "GKZ;GEMEINDENAME\n30101;Eins\n");
    const zipDatei = path.join(ordner, "Adresse_Relationale_Tabellen_Stichtagsdaten_20261001.zip");
    await writeFile(zipDatei, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));

    const zeilenA: string[] = [];
    for await (const z of zipEintragZeilen(zipDatei, "adresse.CSV")) zeilenA.push(z);
    assert.equal(zeilenA[0], ADR_KOPF);
    assert.equal(zeilenA.length, adressen.length + 1);
    assert.ok(zeilenA.every((z) => !z.includes("\r")));

    const ergebnis = await adressenZuordnen(zipDatei, [A, B, C]);
    assert.equal(ergebnis.zeilen, adressen.length);
    assert.deepEqual(ergebnis.ohne, [C.skz]);
    assert.equal(ergebnis.adressen.length, 2);
    const [ra, rb] = ergebnis.adressen;
    assert.equal(ra.skz, A.skz);
    assert.equal(ra.strasse, "Haupt straße 12");
    assert.equal(ra.plz, "3100");
    assert.ok(Math.abs(ra.abstand - 20) < 0.2, `Abstand ${ra.abstand}`);
    assert.deepEqual({ ...rb, abstand: Math.round(rb.abstand) }, { skz: B.skz, plz: "3201", strasse: "Moarhof 7", abstand: 40 });

    // maxAbstand kleiner: A nimmt nichts mehr; größer: C bekommt Nr. 50
    assert.deepEqual((await adressenZuordnen(zipDatei, [A], 10)).ohne, [A.skz]);
    const weit = await adressenZuordnen(zipDatei, [C], 250);
    assert.equal(weit.adressen[0].strasse, "Haupt straße 50");
    // ohne nähere Adresse: die 80-m-Adresse mit "" im Straßennamen
    const nurZweite = new JSZip();
    nurZweite.file("ADRESSE.csv", [ADR_KOPF, adressen[1]].join("\n"));
    nurZweite.file("STRASSE.csv", strasseCsv);
    const zipZwei = path.join(ordner, "zwei.zip");
    await writeFile(zipZwei, await nurZweite.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
    assert.equal((await adressenZuordnen(zipZwei, [A])).adressen[0].strasse, 'Schul"gasse 3a');

    // STORED-ZIP, letzte Zeile ohne Zeilenende, Umlaute
    const gespeichert = new JSZip();
    gespeichert.file("daten/Liste.CSV", "eins;zwei\nÄrger;Straße\r\ndrei");
    const zipStored = path.join(ordner, "stored.zip");
    await writeFile(zipStored, await gespeichert.generateAsync({ type: "nodebuffer", compression: "STORE" }));
    const zeilenS: string[] = [];
    for await (const z of zipEintragZeilen(zipStored, "liste.csv")) zeilenS.push(z);
    assert.deepEqual(zeilenS, ["eins;zwei", "Ärger;Straße", "drei"]);
    await assert.rejects(async () => {
      for await (const z of zipEintragZeilen(zipStored, "ADRESSE.csv")) void z;
    }, /ADRESSE\.csv fehlt/);
    await assert.rejects(async () => {
      for await (const z of zipEintragZeilen(path.join(ordner, "gibtsnicht.zip"), "x.csv")) void z;
    });

    // fehlende Spalten
    const kaputt = new JSZip();
    kaputt.file("ADRESSE.csv", "ADRCD;GKZ;PLZ;SKZ;RW\n1;30101;3100;100;1\n");
    const zipKaputt = path.join(ordner, "kaputt.zip");
    await writeFile(zipKaputt, await kaputt.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
    await assert.rejects(adressenZuordnen(zipKaputt, [A]), (f: Error) => {
      assert.match(f.message, /Spalten fehlen: HNR_ADR_ZUSAMMEN, HOFNAME, HW, EPSG/);
      return true;
    });

    // 6. Laufzeit: 300.000 Adressen, 2.500 Schulen in 300 Gemeinden
    let zufall = 42;
    const rnd = () => ((zufall = (zufall * 1103515245 + 12345) % 2147483648) / 2147483648);
    const schulen: SchulOrt[] = [];
    for (let i = 0; i < 2500; i++) {
      const g = 40000 + (i % 300);
      schulen.push({ skz: String(400000 + i), gkz: String(g), lon: 14 + (i % 300) * 0.008 + rnd() * 0.005, lat: 47 + rnd() * 0.05 });
    }
    const gkSchulen = schulen.map((s) => ({ s, p: wgs84ZuGk(s.lon, s.lat, 31255) }));
    const teile: string[] = [ADR_KOPF];
    for (let i = 0; i < 300_000; i++) {
      const { s, p } = gkSchulen[i % gkSchulen.length];
      const gkz = rnd() < 0.7 ? s.gkz : String(50000 + (i % 1000));
      teile.push(adrZeile({ adrcd: i, gkz, plz: "4000", skz: String(1000 + (i % 5000)), hnr: String(i % 200), rw: (p.x + (rnd() - 0.5) * 2000).toFixed(2), hw: (p.y + (rnd() - 0.5) * 2000).toFixed(2), epsg: 31255 }));
    }
    const strassen = [STR_KOPF];
    for (let i = 1000; i < 6000; i++) strassen.push(`${q(i)};${q("Gasse " + i)};;;;;`);
    const gross = new JSZip();
    gross.file("x/ADRESSE.csv", teile.join("\r\n"));
    gross.file("x/STRASSE.csv", strassen.join("\r\n"));
    const zipGross = path.join(ordner, "gross.zip");
    await writeFile(zipGross, await gross.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
    const t0 = performance.now();
    const g = await adressenZuordnen(zipGross, schulen);
    const dauer = (performance.now() - t0) / 1000;
    console.log(`Laufzeit: ${g.zeilen} Zeilen, ${schulen.length} Schulen → ${g.adressen.length} Adressen, ${g.ohne.length} ohne, ${dauer.toFixed(2)} s`);
    assert.equal(g.zeilen, 300_000);
    assert.equal(g.adressen.length + g.ohne.length, schulen.length);
    assert.ok(g.adressen.every((x) => x.abstand <= 150 && /^Gasse \d+ \d+$/.test(x.strasse)));
    assert.ok(dauer < 15, `zu langsam: ${dauer.toFixed(1)} s`);
  } finally {
    await rm(ordner, { recursive: true, force: true });
  }
}

zipTeil()
  .then(() => console.log("ok"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

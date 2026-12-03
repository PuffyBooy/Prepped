// Schuladressen aus dem BEV-Adressregister (lib/bev-adressen.ts, lib/schul-adressen.ts, scripts/schuladressen.ts):
// 1 Einheitstest (tests/einheit/bev-adressen.ts): Gauß-Krüger ↔ WGS84, ZIP lesen, Zuordnung
// 2 Abgleich mit einer kleinen ZIP im BEV-Format + Schulverzeichnis-CSV mit Punkten (wie Statistik Austria):
//   nächste Adresse in derselben Gemeinde (nicht die nähere in der Nachbargemeinde), Straße + Hausnummer + PLZ,
//   Stichtag in adresse_stand; von Hand gepflegte Adresse bleibt; zu weit weg → keine Adresse; Trockenlauf schreibt nichts
// 3 zweiter Lauf: nichts geändert; Protokoll in schulverzeichnis_import
// 4 Schulseite zeigt Adresse + „© Österreichisches Adressregister, Stichtagsdaten vom 01.10.2026“; Suche nach der Straße
// 5 Admin ändert die Adresse von Hand (wie schuleSpeichern) → nächster Lauf überschreibt sie nicht
// Am Ende: Test-Schulen und Dateien weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const JSZip = require('jszip');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const REPO = path.resolve(__dirname, '../..');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), 'p113-'));
const ZIP = path.join(ORDNER, 'Adresse_Relationale_Tabellen_Stichtagsdaten_20261001.zip');
const CSV = path.join(ORDNER, 'schulen.csv');

function lauf(...a) {
  try {
    return { ok: true, text: execFileSync('npx', ['tsx', 'scripts/schuladressen.ts', '--zip', ZIP, '--csv', CSV, ...a], { cwd: REPO, env: { ...process.env, DATABASE_URL: DB }, stdio: ['pipe', 'pipe', 'pipe'] }).toString() };
  } catch (e) {
    return { ok: false, text: String(e.stdout ?? '') + String(e.stderr ?? '') };
  }
}
const aufraeumen = () => sql(`delete from schule where skz in ('911301','911302','911303','911304'); delete from schulverzeichnis_import where quelle like 'BEV%'`);

// Punkte (WGS84) und dazu passende Adressen in Gauß-Krüger M34 (EPSG 31256), gerechnet mit pyproj
// A = Stephansdom (3046.10 / 341121.93), B = 400 m weiter westlich (2739.95 / 341300.48), C = Graz (-67806.81 / 215007.33)
const SCHULEN_CSV = [
  'FID,SKZ,GMNR,GEMNAME,BEZEICHNUNG,ERHALTER,TYP,geom',
  'S.1,911301,90101,Wien,P113 Gymnasium am Dom,öffentl.,AHS,POINT (48.208493 16.373118)', // Achsen wie WFS 2.0 in EPSG:4326 (Breite zuerst)
  'S.2,911302,90101,Wien,P113 Mittelschule Hand,öffentl.,NMSH,POINT (16.369 48.2101)',
  'S.3,911303,60101,Graz,P113 HAK Graz,öffentl.,BMHSK,POINT (15.4395 47.0707)',
  'S.4,911304,90101,Wien,P113 Volksschule,öffentl.,VS,POINT (16.373118 48.208493)',
].join('\n');
const ADRESSE_KOPF = 'ADRCD;GKZ;OKZ;PLZ;SKZ;ZAEHLSPRENGEL;HAUSNRTEXT;HAUSNRZAHL1;HAUSNRBUCHSTABE1;HAUSNRVERBINDUNG1;HAUSNRZAHL2;HAUSNRBUCHSTABE2;HAUSNRBEREICH;HNR_ADR_ZUSAMMEN;GNRADRESSE;HOFNAME;RW;HW;EPSG;QUELLADRESSE;BESTIMMUNGSART';
const adr = (adrcd, gkz, plz, skz, hnr, rw, hw) => `"${adrcd}";"${gkz}";"01";"${plz}";"${skz}";"001";"";"${hnr}";"";"";"";"";"";"${hnr}";"0";"";${rw};${hw};31256;"BEV";"1"`;
const ADRESSEN = [
  ADRESSE_KOPF,
  adr('1000001', '90101', '1010', '000001', '3', '3061.10', '341121.93'), // 15 m neben A
  adr('1000002', '90101', '1010', '000002', '1', '3136.10', '341121.93'), // 90 m neben A
  adr('1000003', '30201', '3100', '000003', '9', '3048.10', '341121.93'), // 2 m neben A, aber andere Gemeinde (Wiener Bezirke zählen als eine Gemeinde)
  adr('1000004', '90101', '1010', '000002', '5', '2745.95', '341300.48'), // 6 m neben B
  adr('1000005', '60101', '8010', '000004', '7', '-67806.81', '215407.33'), // 400 m neben C
  adr('1000006', '90101', '1010', '000001', '99', '#', '#'), // ohne Koordinate
];
const STRASSEN = [
  'SKZ;STRASSENNAME;STRASSENNAMENZUSATZ;SZUSADRBEST;GKZ;ZUSTELLORT;ZUSTELLORT_ID',
  '"000001";"Stephansplatz";"";"";"90101";"Wien";"1"',
  '"000002";"Rotenturmstraße";"";"";"90101";"Wien";"1"',
  '"000003";"Falsche Gasse";"";"";"30201";"St. Pölten";"1"',
  '"000004";"Grazer Straße";"";"";"60101";"Graz";"1"',
];

(async () => {
  try {
    console.log('1 Einheitstest');
    let einheit = { ok: true, text: '' };
    try {
      execFileSync('npx', ['tsx', 'tests/einheit/bev-adressen.ts'], { cwd: REPO, stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) {
      einheit = { ok: false, text: (String(e.stdout ?? '') + String(e.stderr ?? '')).slice(-600) };
    }
    pruef(einheit.ok, 'tests/einheit/bev-adressen.ts läuft durch' + (einheit.ok ? '' : ': ' + einheit.text));

    aufraeumen();
    sql(`insert into schule (skz, slug, name, ort, plz, strasse, bundesland, schultyp, status) values
      ('911301', 'p113-dom', 'P113 Gymnasium am Dom', 'Wien', '', '', 'Wien', 'AHS', 'verzeichnis'),
      ('911302', 'p113-hand', 'P113 Mittelschule Hand', 'Wien', '1010', 'Handgasse 1', 'Wien', 'MS', 'verzeichnis'),
      ('911303', 'p113-graz', 'P113 HAK Graz', 'Graz', '', '', 'Steiermark', 'BHS', 'verzeichnis')`);
    const zip = new JSZip();
    zip.file('Adresse_Relationale_Tabellen/ADRESSE.csv', '﻿' + ADRESSEN.join('\r\n') + '\r\n');
    zip.file('Adresse_Relationale_Tabellen/STRASSE.csv', '﻿' + STRASSEN.join('\r\n') + '\r\n');
    fs.writeFileSync(ZIP, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
    fs.writeFileSync(CSV, SCHULEN_CSV);

    console.log('2 Abgleich');
    let r = lauf('--trocken');
    pruef(r.ok && /Trockenlauf/.test(r.text), 'Trockenlauf: ' + r.text.split('\n')[0]);
    pruef(sql(`select strasse from schule where skz = '911301'`) === '', 'Trockenlauf schreibt nichts');
    r = lauf();
    pruef(r.ok && /Gefunden: 1 · geändert: 1 · ohne Adresse: 1 · von Hand: 1/.test(r.text), r.text.trim().split('\n').join(' | '));
    pruef(sql(`select strasse || '|' || plz || '|' || adresse_stand from schule where skz = '911301'`) === 'Stephansplatz 3|1010|2026-10-01', 'nächste Adresse derselben Gemeinde, Stichtag aus dem Dateinamen');
    pruef(sql(`select strasse || '|' || (adresse_stand is null)::text from schule where skz = '911302'`) === 'Handgasse 1|true', 'von Hand gepflegte Adresse bleibt');
    pruef(sql(`select strasse from schule where skz = '911303'`) === '', 'nichts in 150 m → keine Adresse');
    pruef(sql(`select count(*) from schule where skz = '911304'`) === '0', 'Volksschule (nicht im Verzeichnis übernommen) nicht angelegt');

    console.log('3 Zweiter Lauf');
    r = lauf();
    pruef(r.ok && /geändert: 0/.test(r.text), 'nichts geändert: ' + r.text.split('\n')[0]);
    pruef(sql(`select count(*) from schulverzeichnis_import where quelle like 'BEV%'`) === '2', 'beide Läufe im Protokoll (Trockenlauf nicht)');

    console.log('4 Schulseite und Suche');
    const seite = await fetch(B + '/schule/p113-dom');
    const html = seite.ok ? await seite.text() : '';
    pruef(html.includes('Stephansplatz 3') && html.includes('© Österreichisches Adressregister, Stichtagsdaten vom 01.10.2026'), 'Schulseite: Adresse und Namensnennung');
    const j = await (await fetch(B + '/api/schulen/suche?q=' + encodeURIComponent('p113 stephansplatz'))).json();
    pruef(j.schulen.some((s) => s.slug === 'p113-dom'), 'Suche nach der Straße findet die Schule');

    console.log('5 Von Hand geändert → bleibt');
    // wie lib/schulen-admin.ts schuleSpeichern: andere Straße/PLZ → adresse_stand null
    sql(`update schule set strasse = 'Domgasse 2', adresse_stand = case when strasse = 'Domgasse 2' and plz = '1010' then adresse_stand else null end where skz = '911301'`);
    r = lauf();
    pruef(sql(`select strasse || '|' || (adresse_stand is null)::text from schule where skz = '911301'`) === 'Domgasse 2|true', 'nächster Lauf überschreibt die Hand-Adresse nicht');
  } catch (e) {
    fail++;
    console.log('  ✗ Fehler:', e);
  } finally {
    try { aufraeumen(); } catch {}
    fs.rmSync(ORDNER, { recursive: true, force: true });
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

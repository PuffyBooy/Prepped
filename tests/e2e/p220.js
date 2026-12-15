// p220 · SQL-Übung (Schalter „sql_uebung“): SQL gegen eine Beispiel-Datenbank im Browser (PGlite) ausführen und prüfen
//   lib/code/sql-baustein.ts, lib/code/sql-vergleich.ts, components/bloecke/SqlFeld.tsx, lib/code/ausfuehren.ts
// 1 PGlite-Dateien: wasm mit CORS/CORP, unbekannte Datei 404
// 2 Lernseite (Blöcke per SQL): Tabellen der Beispiel-Datenbank, Tabelle antippen → erste Zeilen, Ausführen → Ergebnistabelle
// 3 Prüfen: falsche Reihenfolge („fehlt ORDER BY?“), falsche Zeilen („fehlen“/„gehören nicht“), falsche Spaltenanzahl,
//   Fehler mit Zeile (markiert), Tipp, Musterlösung erst nach 3 Versuchen, übernehmen → richtig
// 4 Prüf-Abfrage (UPDATE-Aufgabe): falsch → Hinweise, richtig → stimmt; NULL grau; eigenes SQL bleibt nach dem Neuladen
// 5 Handy (390 px, dunkel): kein waagrechtes Scrollen; Screenshots hell und dunkel
// 6 Baukasten (Admin): Palette „Informatik“ mit SQL-Übung, Vorschau interaktiv
// 7 Schalter aus: Text-Ersatz mit Tabellen und Musterlösung, nicht in der Palette
// Am Ende: Bausteine weg, Schalter wie vorher (bzw. tester).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P220_BILDER || '/mnt/project-files/bhs-informatik/etappe2/sql/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const K = 'sql_uebung';
const VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch {}

const SCHEMA = `CREATE TABLE klasse (
  id INTEGER PRIMARY KEY,
  name VARCHAR(10) NOT NULL,
  vorstand VARCHAR(40)
);
CREATE TABLE schueler (
  id INTEGER PRIMARY KEY,
  vorname VARCHAR(30) NOT NULL,
  nachname VARCHAR(30) NOT NULL,
  klasse_id INTEGER REFERENCES klasse(id)
);
INSERT INTO klasse VALUES (1, '3AHIT', 'Huber'), (2, '3BHIT', NULL), (3, '4AHIT', 'Wagner');
INSERT INTO schueler VALUES (1, 'Lena', 'Berger', 1), (2, 'Jonas', 'Fischer', 1), (3, 'Mia', 'Hofer', 1), (4, 'Paul', 'Moser', 2),
  (5, 'Sara', 'Leitner', 2), (6, 'Elias', 'Pichler', 3), (7, 'Anna', 'Steiner', 3), (8, 'David', 'Wimmer', 3), (9, 'Laura', 'Auer', 3);
`;
const LOESUNG = 'SELECT k.name, COUNT(*) AS anzahl\nFROM klasse k\nJOIN schueler s ON s.klasse_id = k.id\nGROUP BY k.name\nORDER BY k.name;\n';
const P220_BLOECKE = JSON.stringify([
  {
    id: 'p220-gruppe', typ: 'sql', titel: 'P220 Schüler:innen pro Klasse', text: 'P220 Wie viele Schüler:innen sind in jeder Klasse? Sortiert nach Klassenname.',
    schema: SCHEMA, start: 'SELECT *\nFROM schueler;\n', loesung: LOESUNG, pruefung: '', reihenfolge: true,
    tipps: ['P220 Tipp eins: JOIN über klasse_id.', 'P220 Tipp zwei: GROUP BY.'],
  },
  {
    id: 'p220-update', typ: 'sql', titel: 'P220 Umbenennen', text: 'P220 Die Klasse mit der id 2 heißt ab jetzt 4BHIT.',
    schema: SCHEMA, start: '', loesung: "UPDATE klasse SET name = '4BHIT' WHERE id = 2;\n", pruefung: 'SELECT * FROM klasse ORDER BY id', reihenfolge: false, tipps: [],
  },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p220%'), '[]'::jsonb) where ${SEITE_SQL}`);

async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p190)
  for (const aktion of ['wieder', 'test']) {
    const z = admin.locator(`#schalter-fertig tr[data-schalter="${K}"] [data-aktion="${aktion}"]`);
    if (!(await z.count())) continue;
    await z.locator('button').first().click();
    await z.locator('button[data-bestaetigen]').click();
    await z.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${K}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2400 });
  await p.waitForTimeout(400);
  try { await el.screenshot({ path: path.join(SHOTS, name) }); } catch (e) { console.log('  (Screenshot nicht gespeichert:', String(e).slice(0, 120), ')'); }
  await p.setViewportSize(vp);
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);
const ausgabe = (sec) => sec.locator('[data-sql="ergebnis"]').innerText();
const urteil = (sec) => sec.locator('[data-sql="urteil"]').innerText();
async function pruefen(sec, code) {
  if (code !== undefined) await sec.locator('[data-sql="feld"]').fill(code);
  const versuch = async () => ((await sec.locator('[data-sql="urteil"]').count()) ? Number(await sec.locator('[data-sql="urteil"]').getAttribute('data-versuch')) : 0);
  const vorher = await versuch();
  await sec.locator('[data-sql="pruefen"]').click();
  await warte(async () => (await versuch()) > vorher, 60000);
  return urteil(sec);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P220_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 PGlite-Dateien');
    const w = await fetch(B + '/api/code/pglite/pglite.wasm', { method: 'HEAD' });
    pruef(w.status === 200 && w.headers.get('content-type') === 'application/wasm' && w.headers.get('access-control-allow-origin') === '*', `PGlite: wasm mit CORS (${w.status})`);
    pruef((await fetch(B + '/api/code/pglite/package.json')).status === 404, 'nur erlaubte Dateien');

    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('2 Beispiel-Datenbank und Ausführen');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + SEITE);
    await s.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('prepped-sql:p220')) localStorage.removeItem(k); });
    await s.reload();
    const g = s.locator('section.sql-baustein[data-bereit]').filter({ hasText: 'P220 Schüler:innen pro Klasse' });
    await g.waitFor({ timeout: 15000 });
    pruef((await s.locator('section.sql-baustein').count()) === 2, 'zwei SQL-Übungen');
    await g.scrollIntoViewIfNeeded();
    pruef(await warte(async () => (await g.locator('[data-sql="tabelle"]').count()) === 2, 60000), `Tabellen der Beispiel-Datenbank (${await g.locator('[data-sql="tabelle"]').count()})`);
    const tabText = await g.locator('[data-sql="tabelle"][data-name="schueler"]').innerText();
    pruef(tabText.includes('klasse_id') && tabText.includes('→ klasse') && tabText.includes('nachname'), `Spalten mit Fremdschlüssel („${tabText.replace(/\s+/g, ' ')}“)`);
    await g.locator('[data-sql="tabelle"][data-name="schueler"]').click();
    pruef(await warte(async () => { const t = await g.locator('[data-sql="daten"]').innerText(); return t.includes('Lena') && t.includes('9 Zeilen'); }, 20000), 'Tabelle antippen: erste Zeilen');
    await g.locator('[data-sql="tabelle"][data-name="klasse"]').click();
    pruef(await warte(async () => (await g.locator('[data-sql="daten"] td.sql-null').count()) === 1, 20000), 'NULL grau markiert');
    await g.locator('[data-sql="ausfuehren"]').click();
    pruef(await warte(async () => (await g.locator('[data-sql="ergebnis"] .sql-tabelle tbody tr').count()) === 9, 30000), `Ausführen: 9 Zeilen („${(await ausgabe(g)).slice(0, 60)}“)`);
    await g.locator('[data-sql="feld"]').fill('SELECT count(*) FROM schueler');
    await g.locator('[data-sql="feld"]').press('Control+Enter');
    pruef(await warte(async () => (await g.locator('[data-sql="ergebnis"] td').first().innerText().catch(() => '')) === '9', 20000), 'Strg+Enter führt aus');

    console.log('3 Prüfen');
    let u = await pruefen(g, 'SELECT k.name, COUNT(*)\nFROM klasse k JOIN schueler s ON s.klasse_id = k.id\nGROUP BY k.name\nORDER BY k.name DESC;');
    pruef(u.includes('Reihenfolge stimmt nicht – fehlt ORDER BY?'), `Reihenfolge („${u.replace(/\n/g, ' ')}“)`);
    pruef(await g.locator('[data-sql="loesung"]').isDisabled(), 'Lösung nach 1 Versuch gesperrt');
    u = await pruefen(g, 'SELECT k.name, COUNT(*)\nFROM klasse k JOIN schueler s ON s.klasse_id = k.id\nWHERE s.id < 8\nGROUP BY k.name ORDER BY k.name;');
    pruef(u.includes('Es fehlen Zeilen, z. B. (4AHIT, 4)') && u.includes('gehören nicht ins Ergebnis: (4AHIT, 2)'), `fehlende/überzählige Zeilen („${u.replace(/\n/g, ' ')}“)`);
    u = await pruefen(g, 'SELECT name FROM klasse WHERE id < 3;');
    pruef(u.includes('1 Spalte, erwartet sind 2 Spalten') && u.includes('2 statt 3 Zeilen'), `Spalten- und Zeilenanzahl („${u.replace(/\n/g, ' ')}“)`);
    u = await pruefen(g, 'SELECT name,\n  anzahl\nFROM klasse;');
    const fehlerText = await g.locator('[data-sql="fehler"]').innerText().catch(() => '');
    pruef(u.includes('Fehler') && fehlerText.includes('Zeile 2') && fehlerText.includes('anzahl'), `Fehler mit Zeile („${fehlerText}“)`);
    pruef((await g.locator('.code-zahlen span.fehler').innerText().catch(() => '')) === '2', 'Zeile 2 im Editor markiert');
    await g.locator('[data-sql="tipp"]').click();
    pruef((await g.locator('.code-tipp').innerText()).includes('P220 Tipp eins'), 'Tipp 1 aufgedeckt');
    pruef(!(await g.locator('[data-sql="loesung"]').isDisabled()), 'nach 3 Versuchen: Lösung frei');
    await g.locator('[data-sql="loesung"]').click();
    pruef((await g.locator('[data-sql="loesung-text"]').innerText()).includes('GROUP BY k.name'), 'Musterlösung sichtbar');
    await g.locator('[data-sql="uebernehmen"]').click();
    u = await pruefen(g);
    pruef(u.includes('Richtig') && (await g.locator('[data-sql="urteil"]').getAttribute('data-ok')) === '1', `Musterlösung: richtig („${u.replace(/\n/g, ' ')}“)`);
    u = await pruefen(g, 'select K.NAME, count(s.id)::numeric(5,1) from klasse k join schueler s on s.klasse_id = k.id group by k.name order by 1');
    pruef(u.includes('Richtig'), `andere Schreibweise, Zahl als 3.0 → auch richtig („${u.replace(/\n/g, ' ')}“)`);
    await bild(s, g, 'p220-sql-hell.png');

    console.log('4 Prüf-Abfrage (UPDATE)');
    const up = s.locator('section.sql-baustein[data-bereit]').filter({ hasText: 'P220 Umbenennen' });
    await up.scrollIntoViewIfNeeded();
    u = await pruefen(up, "UPDATE klasse SET name = '4BHIT';");
    pruef(u.includes('Es fehlen Zeilen') && u.includes('gehören nicht ins Ergebnis'), `UPDATE ohne WHERE → Hinweise („${u.replace(/\n/g, ' ')}“)`);
    pruef((await up.locator('[data-sql="nachher"]').innerText()).includes('Danach in der Datenbank'), 'Ergebnis der Prüf-Abfrage sichtbar');
    pruef((await ausgabe(up)).includes('3 Zeilen betroffen'), 'betroffene Zeilen angezeigt');
    u = await pruefen(up, "UPDATE klasse\nSET name = '4BHIT'\nWHERE id = 2;");
    pruef(u.includes('Richtig'), `UPDATE mit WHERE → richtig („${u.replace(/\n/g, ' ')}“)`);
    await s.reload();
    const up2 = s.locator('section.sql-baustein[data-bereit]').filter({ hasText: 'P220 Umbenennen' });
    await up2.waitFor();
    pruef(await warte(async () => (await up2.locator('[data-sql="feld"]').inputValue()).includes('WHERE id = 2'), 5000), 'eigenes SQL bleibt nach dem Neuladen');

    console.log('5 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
    seiten.push(h);
    await h.goto(B + SEITE);
    const hg = h.locator('section.sql-baustein[data-bereit]').filter({ hasText: 'P220 Schüler:innen pro Klasse' });
    await hg.waitFor();
    await hg.scrollIntoViewIfNeeded();
    await warte(async () => (await hg.locator('[data-sql="tabelle"]').count()) === 2, 60000);
    await hg.locator('[data-sql="tabelle"][data-name="schueler"]').click();
    await warte(async () => (await hg.locator('[data-sql="daten"]').innerText()).includes('Lena'), 20000);
    await hg.locator('[data-sql="feld"]').fill('SELECT s.vorname, s.nachname, k.name AS klasse, k.vorstand, s.id * 1000 AS eine_lange_spalte\nFROM schueler s JOIN klasse k ON k.id = s.klasse_id;');
    await hg.locator('[data-sql="ausfuehren"]').click();
    await warte(async () => (await hg.locator('[data-sql="ergebnis"] .sql-tabelle tbody tr').count()) === 9, 30000);
    await hg.locator('[data-sql="pruefen"]').click();
    await warte(async () => (await hg.locator('[data-sql="urteil"]').count()) > 0, 30000);
    const breite = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breite <= 391, `Handy: kein waagrechtes Scrollen (${breite} px)`);
    await bild(h, hg, 'p220-sql-handy-dunkel.png');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    const dup = d.locator('section.sql-baustein[data-bereit]').filter({ hasText: 'P220 Umbenennen' });
    await dup.waitFor();
    await dup.scrollIntoViewIfNeeded();
    await warte(async () => (await dup.locator('[data-sql="tabelle"]').count()) === 2, 60000);
    await dup.locator('[data-sql="tabelle"][data-name="klasse"]').click();
    await pruefen(dup, "UPDATE klasse SET name = '4BHIT' WHERE id = 3;");
    await bild(d, dup, 'p220-sql-update-dunkel.png');

    console.log('6 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p220-gruppe"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    pruef((await palette(admin)).includes('sql'), 'Palette: SQL-Übung');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p220-gruppe"] section.sql-baustein').count()) === 1, 'Vorschau interaktiv');

    console.log('7 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + SEITE);
    pruef((await s.locator('section.sql-baustein').count()) === 0, 'aus: keine SQL-Übung');
    const ers = await s.locator('.fb-ersatz[data-ersatz="sql"]').first().innerText();
    pruef(ers.includes('P220 Schüler:innen pro Klasse') && ers.includes('schueler (id, vorname, nachname, klasse_id)') && ers.includes('Musterlösung') && ers.includes('GROUP BY k.name'), 'aus: Aufgabe, Tabellen und Musterlösung als Text');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p220-gruppe"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    pruef(!(await palette(admin)).includes('sql'), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    const v = VORHER || 'tester';
    sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', '${v}') on conflict (schluessel) do update set stufe = '${v}'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

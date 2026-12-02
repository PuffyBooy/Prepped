// Mitschrift als PDF online stellen: PDF hochladen → wird im Hintergrund schonend verkleinert (gleich viele Seiten, Text
// bleibt), „Als PDF online stellen“ legt eine sichtbare Seite an, die das PDF unverändert zeigt; Schüler sehen und laden es,
// auf dem Handy gibt es „PDF öffnen“; PDFs ohne große Bilder bleiben, wie sie sind; Baustein-Option im Editor
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { PDFDocument, StandardFonts } = require('pdf-lib');
const B = 'http://localhost:3000';
const ORDNER = path.join(__dirname, '../../uploads/material');
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = async (f, ms) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };
async function login(b, n, pw, viewport = { width: 1200, height: 900 }) { const c = await b.newContext({ viewport }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const THEMA = 'mathematik/lineare-funktionen';
const zeile = (id) => { const [datei, groesse, status, vorher] = sql(`select datei, groesse, verkleinern_status, coalesce(verkleinern_vorher, 0) from material where id=${id}`).split('|'); return { datei, groesse: Number(groesse), status, vorher: Number(vorher) }; };
const jetztVerkleinern = () => sql(`update job set faellig_am = now() where art = 'verkleinern' and status = 'wartet'`);
const seitenZahl = async (buf) => (await PDFDocument.load(buf)).getPageCount();
const text = (datei) => execFileSync('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-sDEVICE=txtwrite', '-o', '-', datei]).toString();

/** „Eingescannte Mitschrift“: 3 Seiten A4, je ein 300-dpi-Scan (JPEG) und eine Zeile echter Text */
async function scanPdf(ziel) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++) {
    let linien = '';
    for (let y = 300; y < 4800; y += 120) linien += `<path d="M200 ${y} ${Array.from({ length: 30 }, (_, k) => `L${200 + k * 100} ${y + Math.round(Math.sin(k * 1.7 + y + i) * 40)}`).join(' ')}" stroke="#1a2a6c" stroke-width="7" fill="none"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3508"><rect width="100%" height="100%" fill="#f7f5ee"/>${linien}</svg>`;
    const bild = await doc.embedJpg(await sharp(Buffer.from(svg)).jpeg({ quality: 95 }).toBuffer());
    const p = doc.addPage([595, 842]);
    p.drawImage(bild, { x: 0, y: 0, width: 595, height: 842 });
    p.drawText(`Seite ${i + 1} p64 Mitschrift Integralrechnung`, { x: 40, y: 810, size: 14, font });
  }
  fs.writeFileSync(ziel, await doc.save());
}

(async () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'p64-'));
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`delete from stoff_seite where titel like 'p64-%'; delete from material where titel like 'p64-%' or dateiname like 'p64-%'; delete from job where art = 'verkleinern'`);
  const SCAN = path.join(t, 'p64-mitschrift.pdf');
  await scanPdf(SCAN);
  const TEXT = path.join(t, 'p64-text.pdf');
  {
    const d = await PDFDocument.create();
    const f = await d.embedFont(StandardFonts.Helvetica);
    d.addPage([595, 842]).drawText('p64 nur Text', { x: 40, y: 800, size: 14, font: f });
    fs.writeFileSync(TEXT, await d.save());
  }
  const b = await chromium.launch();
  try {
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const hoch = async (datei, name) => (await (await l.request.put(B + `/api/material/hochladen?name=${encodeURIComponent(name)}&urheberrecht=1&thema=${encodeURIComponent(THEMA)}`, { data: fs.readFileSync(datei) })).json()).id;

    console.log('1 Eingescannte Mitschrift (PDF) → später verkleinert, Inhalt bleibt');
    const vorherBytes = fs.statSync(SCAN).size;
    const pdf = await hoch(SCAN, 'p64-mitschrift.pdf');
    pruef(zeile(pdf).status === 'wartet', 'wartet aufs Verkleinern');
    jetztVerkleinern();
    pruef(await warte(() => ['fertig', 'fehler', 'unnoetig'].includes(zeile(pdf).status), 90_000), `verkleinert (${zeile(pdf).status})`);
    let z = zeile(pdf);
    pruef(z.status === 'fertig' && z.vorher === vorherBytes && z.groesse < vorherBytes * 0.7, `deutlich kleiner (${Math.round(vorherBytes / 1024)} KB → ${Math.round(z.groesse / 1024)} KB)`);
    const r = await l.request.get(B + `/api/material/${pdf}`);
    const ausgeliefert = Buffer.from(await r.body());
    pruef(ausgeliefert.length === z.groesse && ausgeliefert.subarray(0, 5).toString() === '%PDF-', 'ausgeliefert wird das verkleinerte PDF');
    pruef((await seitenZahl(ausgeliefert)) === 3, 'gleich viele Seiten (3)');
    pruef(/Seite 2 p64 Mitschrift Integralrechnung/.test(text(path.join(ORDNER, z.datei))), 'Text ist noch echter Text (durchsuchbar)');
    pruef(r.headers()['content-type'] === 'application/pdf' && /inline/.test(r.headers()['content-disposition']), 'wird im Browser angezeigt (inline)');
    const csp = r.headers()['content-security-policy'] || '';
    pruef(!/sandbox/.test(csp) && /frame-ancestors 'self'/.test(csp), `PDF-Betrachter des Browsers erlaubt, nur auf der eigenen Seite einbettbar (${csp})`);

    console.log('2 PDF ohne große Bilder → bleibt, wie es ist');
    const nurText = await hoch(TEXT, 'p64-text.pdf');
    const datei0 = zeile(nurText).datei;
    const roh0 = fs.readFileSync(path.join(ORDNER, datei0));
    jetztVerkleinern();
    pruef(await warte(() => ['fertig', 'fehler', 'unnoetig'].includes(zeile(nurText).status), 60_000), `geprüft (${zeile(nurText).status})`);
    pruef(zeile(nurText).status === 'unnoetig' && fs.readFileSync(path.join(ORDNER, datei0)).equals(roh0), 'unverändert (Byte für Byte)');

    console.log('3 Mediathek: „Als PDF online stellen“');
    await l.goto(B + '/unterricht/material');
    const li = l.locator('#alles .material-liste li', { hasText: 'p64-mitschrift' });
    pruef(/verkleinert/.test(await li.innerText()), 'zeigt „von … auf … verkleinert“');
    await li.getByRole('button', { name: 'Als PDF online stellen' }).click();
    await li.locator('.pdf-online .meldung.ok').waitFor();
    const [seiteId, slug, sichtbar, bloecke] = sql(`select id, slug, sichtbar, bloecke from stoff_seite where thema_id='${THEMA}' and titel='p64-mitschrift' order by id desc limit 1`).split('|');
    pruef(sichtbar === 't', 'Seite angelegt und sichtbar');
    const bl = JSON.parse(bloecke);
    pruef(bl.length === 1 && bl[0].typ === 'datei' && bl[0].materialId === pdf && bl[0].anzeigen === true, 'ein Baustein: das PDF, direkt angezeigt');
    pruef((await li.getByRole('link', { name: 'Seite öffnen' }).getAttribute('href')) === `/unterricht/stoff/seite/${seiteId}`, 'Link zur neuen Seite');
    // ohne Thema geht es nicht
    const ohne = sql(`insert into material (besitzer_id, thema_id, art, titel, dateiname, datei, typ, groesse, urheberrecht_bestaetigt) select besitzer_id, null, art, 'p64-ohne-thema', dateiname, datei, typ, groesse, true from material where id=${nurText} returning id`).split('\n')[0];
    await l.reload();
    const liOhne = l.locator('#alles .material-liste li', { hasText: 'p64-ohne-thema' });
    pruef(await liOhne.getByRole('button', { name: 'Als PDF online stellen' }).isDisabled(), 'ohne Thema: Knopf aus („erst einem Thema zuordnen“)');
    void ohne;

    console.log('4 Editor: Baustein „Datei / PDF“ mit „direkt auf der Seite zeigen“');
    await l.goto(B + `/unterricht/stoff/seite/${seiteId}`);
    const haken = l.getByLabel(/PDF direkt auf/);
    pruef((await haken.count()) === 1 && (await haken.isChecked()), 'Haken ist gesetzt');
    pruef((await l.locator('.bk-vorschau iframe.bk-pdf-rahmen').count()) === 1 || (await l.locator('iframe.bk-pdf-rahmen').count()) >= 1, 'Vorschau zeigt das PDF');

    console.log('5 Schüler: sieht die Seite mit dem PDF und darf es laden');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + `/${THEMA}/${slug}`);
    const rahmen = s.locator('iframe.bk-pdf-rahmen');
    pruef((await rahmen.count()) === 1 && (await rahmen.getAttribute('src')).startsWith(`/api/material/${pdf}`), 'PDF eingebettet');
    pruef((await rahmen.isVisible()), 'am Computer sichtbar');
    pruef((await s.getByRole('link', { name: /Herunterladen/ }).getAttribute('href')) === `/api/material/${pdf}?download=1`, 'Herunterladen');
    const rs = await s.request.get(B + `/api/material/${pdf}`);
    pruef(rs.status() === 200 && Buffer.from(await rs.body()).equals(ausgeliefert), 'Schüler bekommt das PDF');
    await s.screenshot({ path: S + 'p64-seite.png', fullPage: true });
    const h = await login(b, 'schueler.a', 'schueler.apass1', { width: 390, height: 844 });
    await h.goto(B + `/${THEMA}/${slug}`);
    pruef(!(await h.locator('iframe.bk-pdf-rahmen').isVisible()) && (await h.getByRole('link', { name: /PDF öffnen/ }).isVisible()), 'Handy: statt Rahmen „PDF öffnen“');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Handy: nichts ragt seitlich hinaus');
    await h.screenshot({ path: S + 'p64-seite-handy.png', fullPage: true });
    // unsichtbar → Schüler kommt nicht mehr an das PDF
    sql(`update stoff_seite set sichtbar=false where id=${seiteId}`);
    pruef((await s.request.get(B + `/api/material/${pdf}`)).status() === 404, 'Seite versteckt → PDF nicht mehr erreichbar');

    console.log('6 Admin: PDFs verkleinern lässt sich ausschalten');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/material');
    const pdfHaken = a.locator('input[name=verkleinernPdf]');
    pruef(await pdfHaken.isChecked(), 'Standard: an');
    await pdfHaken.uncheck();
    await a.getByRole('button', { name: 'Speichern' }).first().click();
    await a.locator('.meldung.ok').first().waitFor();
    await new Promise((r) => setTimeout(r, 5500)); // Einstellungen sind ≤ 5 s zwischengespeichert
    const SCAN2 = path.join(t, 'p64-zwei.pdf');
    await scanPdf(SCAN2);
    fs.appendFileSync(SCAN2, '\n% p64 anders\n');
    const aus = await hoch(SCAN2, 'p64-aus.pdf');
    pruef(zeile(aus).status === '', 'ausgeschaltet → wird nicht verkleinert');
    await pdfHaken.check();
    await a.getByRole('button', { name: 'Speichern' }).first().click();
    await a.locator('.meldung.ok').first().waitFor();
    pruef(l.__fehler.length + s.__fehler.length + h.__fehler.length + a.__fehler.length === 0, 'keine Fehler im Browser');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    const dateien = sql(`select distinct datei from material where titel like 'p64-%' or dateiname like 'p64-%'`).split('\n').filter(Boolean);
    sql(`delete from stoff_seite where titel like 'p64-%'; delete from material where titel like 'p64-%' or dateiname like 'p64-%'; delete from job where art = 'verkleinern'`);
    for (const d of dateien) if (!sql(`select 1 from material where datei='${d}'`)) fs.rmSync(path.join(ORDNER, d), { force: true });
    sql(`delete from protokoll where text like '%p64-%'`);
    fs.rmSync(t, { recursive: true, force: true });
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

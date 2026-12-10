// Große PDFs: Datei-Grenze im Admin, Aufbereitung in Teilen für die KI, Seitenbau mit dem Auszug, Nochmal versuchen
const REPO = require('path').resolve(__dirname, '../..');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const { PDFDocument, StandardFonts } = require(REPO + '/node_modules/pdf-lib');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const warte = async (f, ms = 30000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const THEMA = 'mathematik/lineare-funktionen';
const AUSZUG = __dirname + '/mock-auszug.json';
const hoch = (p, name, daten) => p.request.put(`${B}/api/material/hochladen?name=${encodeURIComponent(name)}&urheberrecht=1&thema=${THEMA}`, { data: daten, headers: { 'content-type': 'application/octet-stream' } });

async function pdfMitSeiten(n) {
  const doc = await PDFDocument.create();
  const f = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= n; i++) doc.addPage([300, 400]).drawText(`P51 Seite ${i}`, { x: 40, y: 340, size: 18, font: f });
  return Buffer.from(await doc.save());
}
async function grossesPdf(mb) {
  const doc = await PDFDocument.create();
  doc.addPage([300, 400]);
  await doc.attach(require('crypto').randomBytes(mb * 1024 * 1024), 'fuellung.bin', { mimeType: 'application/octet-stream' });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const vorMaterial = sql(`select coalesce(max(id),0) from material`);
  const vorSeiten = sql(`select coalesce(max(id),0) from stoff_seite`);
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const altKonfig = sql(`select wert from einstellung where schluessel='material_konfig'`);
  try { fs.unlinkSync(AUSZUG); } catch {}
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Datei-Grenze im Admin');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/material');
    pruef((await a.locator('#m-mb-lehrkraft').inputValue()) === '200' && (await a.locator('#m-mb-schueler').inputValue()) === '50', 'Standard: Dateien bis 200 MB (Lehrkräfte) / 50 MB (Schüler)');
    await a.fill('#m-mb-lehrkraft', '10');
    await a.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(6000);
    pruef(JSON.parse(sql(`select wert from einstellung where schluessel='material_konfig'`)).mbLehrkraft === 10, 'Grenze 10 MB gespeichert');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const r1 = await hoch(l, 'zu-gross.pdf', await grossesPdf(12));
    const j1 = await r1.json();
    pruef(r1.status() === 413 && j1.text.includes('höchstens 10 MB') && j1.text.includes('Material & Videos'), `12-MB-PDF abgelehnt (${j1.text})`);
    await a.fill('#m-mb-lehrkraft', '60');
    await a.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(6000);
    pruef(JSON.parse(sql(`select wert from einstellung where schluessel='material_konfig'`)).mbLehrkraft === 60, `Grenze 60 MB gespeichert (${await a.locator('form .meldung').innerText().catch(() => '')})`);
    pruef((await a.locator('#nginx').innerText()).includes('Kein nginx davor'), 'Admin: Hinweis zu nginx bleibt');

    console.log('2 PDF mit 130 Seiten → in Teilen aufbereitet');
    const r2 = await hoch(l, 'buch-130.pdf', await pdfMitSeiten(130));
    const j2 = await r2.json();
    pruef(r2.status() === 200 && j2.text.includes('bereitet es im Hintergrund'), 'Meldung: wird für die KI aufbereitet');
    const P = j2.id;
    pruef(await warte(() => sql(`select auszug_status from material where id=${P}`) === 'fertig', 30000), 'Aufbereitung fertig');
    const teile = JSON.parse(fs.readFileSync(AUSZUG, 'utf8')).teile;
    pruef(teile.length === 6 && teile[0].von === 1 && teile[0].bis === 25 && teile[5].von === 126 && teile[5].bis === 130 && teile.every((t) => t.gesamt === 130 && t.pdf === '%PDF-'), `6 Teile à höchstens 25 Seiten, jedes ein eigenes PDF (${teile.map((t) => `${t.von}–${t.bis}`).join(', ')})`);
    const auszug = sql(`select auszug from material where id=${P}`);
    pruef(auszug.includes('## Seiten 1–25') && auszug.includes('## Seiten 126–130') && auszug.includes('P51 Abschrift der Seiten 126 bis 130'), 'Auszug: alle Teile mit Seitenangabe');
    pruef(sql(`select seiten from material where id=${P}`) === '130', 'Seitenzahl gespeichert');
    pruef(sql(`select count(*) from ki_nutzung where id > ${vorKosten} and zweck='pdf_auszug'`) === '6', 'Kosten: 6 Anfragen als „pdf_auszug“');

    console.log('3 Großes PDF (25 MB, 1 Seite) → aufbereitet');
    try { fs.unlinkSync(AUSZUG); } catch {}
    const r3 = await hoch(l, 'scan-gross.pdf', await grossesPdf(25));
    const j3 = await r3.json();
    pruef(r3.status() === 200 && j3.text.includes('bereitet'), `25-MB-PDF hochgeladen (Grenze 60 MB) und vorgemerkt (${r3.status()} ${j3.text})`);
    pruef(await warte(() => sql(`select auszug_status from material where id=${j3.id}`) === 'fertig', 30000), 'aufbereitet');
    const t3 = JSON.parse(fs.readFileSync(AUSZUG, 'utf8')).teile;
    pruef(t3.length === 1 && t3[0].bytes < 15 * 1024 * 1024, `Teil ohne den Ballast, klein genug (${t3[0].bytes} Bytes)`);

    console.log('4 Kleines PDF → bleibt wie es ist');
    const r4 = await hoch(l, 'klein.pdf', await pdfMitSeiten(3));
    const j4 = await r4.json();
    await l.waitForTimeout(800);
    pruef(sql(`select auszug_status||'|'||coalesce(seiten::text,'') from material where id=${j4.id}`) === '|3', 'kein Auszug, 3 Seiten gezählt');

    console.log('5 Materialliste');
    await l.goto(`${B}/unterricht/stoff/thema/${THEMA}`);
    const zeile = l.locator('.material-liste li', { hasText: 'buch-130' });
    pruef((await zeile.locator('.pdf-status').innerText()).includes('📚 Für die KI aufbereitet (130 Seiten)'), 'Liste: „📚 Für die KI aufbereitet (130 Seiten)“');
    pruef((await l.locator('.material-liste li', { hasText: 'klein.pdf' }).locator('.pdf-status').count()) === 0, 'kleines PDF: kein Hinweis');
    pruef((await l.locator('#material').innerText()).includes('Dateien bis 60 MB'), 'Upload-Hinweis nennt die neue Grenze');

    console.log('6 Fehler → Nochmal versuchen');
    sql(`update material set auszug_status='fehler', auszug_fehler='P51 Testfehler', auszug=null where id=${j3.id}`);
    await l.reload();
    const z3 = l.locator('.material-liste li', { hasText: 'scan-gross' });
    pruef((await z3.locator('.pdf-status').innerText()).includes('Fehler: P51 Testfehler'), 'Liste: Fehler');
    await z3.getByRole('button', { name: 'Nochmal versuchen' }).click();
    pruef(await warte(() => sql(`select auszug_status from material where id=${j3.id}`) === 'fertig', 30000), 'nochmal aufbereitet');

    console.log('7 Seitenbau mit dem großen PDF');
    await l.goto(`${B}/unterricht/stoff/thema/${THEMA}`);
    await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
    await l.locator('#ki-vorlage').selectOption('stoff');
    const wahl = l.locator('.material-wahl').first();
    for (const box of await wahl.locator('input[name=material]').all()) if (await box.isChecked()) await box.uncheck();
    await wahl.locator('label', { hasText: 'buch-130' }).locator('input').check();
    await wahl.locator('label', { hasText: 'klein' }).locator('input').check();
    for (const box of await l.locator('input[name=dazu]').all()) if (await box.isChecked()) await box.uncheck();
    await l.getByRole('button', { name: /Seite bauen lassen/ }).click();
    pruef(await warte(() => sql(`select count(*) from stoff_seite where id > ${vorSeiten}`) === '1', 60000), 'Seite gebaut');
    const letzt = JSON.parse(fs.readFileSync(__dirname + '/mock-letzt.json', 'utf8'));
    pruef(letzt.texte.includes('Auszug – von der KI abgeschrieben, 130 Seiten') && letzt.texte.includes('## Seiten 126–130'), 'KI bekommt den ganzen Auszug (alle 130 Seiten)');
    pruef(letzt.typen.filter((x) => x === 'document').length === 1, 'nur das kleine PDF geht als Datei mit');
    const hinweis = sql(`select coalesce(ergebnis->>'hinweis','') from ki_auftrag order by id desc limit 1`);
    pruef(!hinweis.includes('ausgelassen'), 'nichts ausgelassen');

    fehler.push(...a.__fehler, ...l.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from ki_auftrag where seite_id in (select id from stoff_seite where id > ${vorSeiten})`);
    sql(`delete from stoff_seite where id > ${vorSeiten}`);
    for (const d of sql(`select datei from material where id > ${vorMaterial} and datei <> ''`).split('\n').filter(Boolean)) try { fs.unlinkSync(REPO + '/uploads/material/' + d); } catch {}
    sql(`delete from material where id > ${vorMaterial}`);
    sql(`delete from ki_nutzung where id > ${vorKosten}`);
    if (altKonfig) sql(`update einstellung set wert='${altKonfig.replace(/'/g, "''")}' where schluessel='material_konfig'`);
    else sql(`delete from einstellung where schluessel='material_konfig'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

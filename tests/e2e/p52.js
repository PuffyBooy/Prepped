// Viele Dateien beim Seitenbau: mehr als 20 wählbar; was nicht in eine KI-Anfrage passt, wird vorher abgeschrieben (und gemerkt)
const REPO = require('path').resolve(__dirname, '../..');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 400)); } return false; };
const THEMA = 'mathematik/lineare-funktionen';
const AUSZUG = __dirname + '/mock-auszug.json';
const ORDNER = __dirname + '/p52-bilder';
require('./bilder-erzeugen')(ORDNER);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const vorMaterial = sql(`select coalesce(max(id),0) from material`);
  const vorSeiten = sql(`select coalesce(max(id),0) from stoff_seite`);
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  try { fs.unlinkSync(AUSZUG); } catch {}
  const b = await chromium.launch();
  const fehler = [];
  const bauen = async (l) => {
    await l.goto(`${B}/unterricht/stoff/thema/${THEMA}`);
    await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
    await l.locator('#ki-vorlage').selectOption('stoff');
    const wahl = l.locator('.material-wahl').first();
    for (const box of await wahl.locator('input[name=material]').all()) if (await box.isChecked()) await box.uncheck();
    for (const box of await wahl.locator('label', { hasText: 'p52-seite-' }).locator('input').all()) await box.check();
    for (const box of await l.locator('input[name=dazu]').all()) if (await box.isChecked()) await box.uncheck();
    const vor = sql(`select count(*) from stoff_seite where id > ${vorSeiten}`);
    await l.getByRole('button', { name: /Seite bauen lassen/ }).click();
    await l.waitForTimeout(1500);
    const meldung = await l.locator('#neu .meldung').innerText().catch(() => '');
    const gebaut = await warte(() => Number(sql(`select count(*) from stoff_seite where id > ${vorSeiten}`)) > Number(vor), 90000);
    return { gebaut, meldung };
  };
  try {
    console.log('1 24 Fotos (je 1,6 MB, zusammen 39 MB) hochladen');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    for (let i = 1; i <= 24; i++) {
      const r = await l.request.put(`${B}/api/material/hochladen?name=p52-seite-${String(i).padStart(2, '0')}.png&urheberrecht=1&thema=${THEMA}`, { data: fs.readFileSync(`${ORDNER}/seite-${i}.png`) });
      if (r.status() !== 200) throw new Error('Upload ' + i + ': ' + (await r.text()));
    }
    pruef(sql(`select count(*) from material where id > ${vorMaterial} and dateiname like 'p52-seite-%'`) === '24', '24 Fotos hochgeladen');

    console.log('2 Seitenbau mit allen 24 (mehr als 20)');
    const r1 = await bauen(l);
    pruef(!r1.meldung.includes('Höchstens'), `24 Materialien angenommen (${r1.meldung.slice(0, 80)})`);
    pruef(r1.gebaut, 'Seite gebaut');
    const letzt = JSON.parse(fs.readFileSync(__dirname + '/mock-letzt.json', 'utf8'));
    const direkt = letzt.typen.filter((x) => x === 'image').length;
    const abgeschrieben = (letzt.texte.match(/P52 Abschrift von p52-seite-/g) || []).length;
    pruef(direkt >= 10 && direkt < 24 && direkt * 1.6 < 24.5, `direkt als Bild: ${direkt} (passt in eine Anfrage, ≤ 24 MB)`);
    pruef(direkt + abgeschrieben === 24, `der Rest vorher abgeschrieben: ${abgeschrieben} – zusammen alle 24`);
    const teile = JSON.parse(fs.readFileSync(AUSZUG, 'utf8')).teile;
    pruef(teile.length === abgeschrieben && teile.every((t) => t.bild && t.bild.startsWith('p52-seite-')), 'je Foto eine Abschrift');
    pruef(sql(`select count(*) from material where id > ${vorMaterial} and auszug_status='fertig'`) === String(abgeschrieben), 'Abschriften gespeichert');
    const hinweis = sql(`select coalesce(ergebnis->>'hinweis','') from ki_auftrag order by id desc limit 1`);
    pruef(hinweis.includes('zusammen zu viel für eine KI-Anfrage') && !hinweis.includes('ausgelassen'), 'Hinweis an die Lehrkraft, nichts ausgelassen');
    pruef(sql(`select count(*) from ki_nutzung where id > ${vorKosten} and zweck='pdf_auszug'`) === String(abgeschrieben), 'Kosten fürs Abschreiben gebucht');

    console.log('3 Nochmal bauen: Abschriften werden wiederverwendet');
    const r2 = await bauen(l);
    pruef(r2.gebaut, 'zweite Seite gebaut');
    pruef(JSON.parse(fs.readFileSync(AUSZUG, 'utf8')).teile.length === abgeschrieben, 'keine neuen Abschriften');
    const l2 = JSON.parse(fs.readFileSync(__dirname + '/mock-letzt.json', 'utf8'));
    pruef(l2.typen.filter((x) => x === 'image').length + (l2.texte.match(/P52 Abschrift von p52-seite-/g) || []).length === 24, 'wieder alle 24 dabei');
    fehler.push(...l.__fehler);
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
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

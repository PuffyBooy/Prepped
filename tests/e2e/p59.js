// KI günstiger: Prüflauf (Admin → KI), Mitschrift abschreiben über den Stapel (Batch, halber Preis) bzw. direkt,
// Lernstoff im Übungsset zwischengespeichert, Kosten richtig verbucht
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1300, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const STAPEL = __dirname + '/mock-stapel.json';
const stapel = () => (fs.existsSync(STAPEL) ? JSON.parse(fs.readFileSync(STAPEL, 'utf8')) : []);
const LEHRERIN = () => sql(`select id from "user" where username='lehrerin'`);
const M = 35; // Tafelbild (PNG) aus den Grunddaten

function mitschriftAuftrag() {
  sql(`update material set text = null, mitschrift = true where id = ${M}`);
  sql(`insert into job (art, schluessel, daten, prioritaet, user_id) values ('mitschrift_text', 'mitschrift_text:${M}', '{"id": ${M}, "ich": {"id": "${LEHRERIN()}", "rolle": "lehrkraft", "benutzername": "lehrerin", "name": "lehrerin"}}', 2, '${LEHRERIN()}')`);
  return Number(sql(`select max(id) from job where art='mitschrift_text'`));
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const altText = sql(`select coalesce(text, '') || '|' || mitschrift from material where id=${M}`);
  const altKonfig = sql(`select wert from einstellung where schluessel='ki_konfig'`);
  sql(`delete from ki_nutzung where zweck in ('ki_pruefung', 'mitschrift', 'mitschrift_stapel')`);
  sql(`delete from einstellung where schluessel='ki_pruefung'`);
  const b = await chromium.launch();
  try {
    console.log('1 Prüflauf');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/ki');
    const p = a.locator('#prueflauf');
    pruef((await p.innerText()).includes('Prüflauf') && (await p.locator('table').count()) === 0, 'Abschnitt da, noch kein Lauf');
    await p.getByRole('button', { name: 'Prüflauf starten' }).click();
    await p.locator('.meldung').waitFor({ timeout: 60000 });
    pruef((await p.locator('.meldung').innerText()).includes('2 von 2 in Ordnung'), `Ergebnis: ${await p.locator('.meldung').innerText()}`);
    await a.reload();
    const zeilen = await p.locator('tbody tr').allInnerTexts();
    pruef(zeilen.length === 2 && zeilen.every((z) => z.startsWith('✓')) && zeilen.some((z) => z.includes('Bausteine, gültig')), `Tabelle mit beiden Prüfungen (${zeilen.map((z) => z.split('\t')[0]).join(' | ')})`);
    pruef(sql(`select count(*) from ki_nutzung where zweck='ki_pruefung'`) === '2', 'Kosten verbucht (2 Anfragen)');
    pruef(sql(`select count(*) from protokoll where text='KI-Prüflauf: 2 von 2 in Ordnung'`) === '1', 'steht im Protokoll');

    console.log('2 Mitschrift über den Stapel (halber Preis)');
    pruef(await a.locator('input[name=stapel]').isChecked(), 'Schalter „Nicht eilige Arbeit zum halben Preis“ ist an');
    const vorStapel = stapel().length;
    const j1 = mitschriftAuftrag();
    pruef(await warte(() => sql(`select fehler from job where id=${j1}`).includes('Stapel'), 30000), 'Job wartet auf den Stapel (ohne Fehlversuch)');
    pruef(stapel().length === vorStapel + 1 && stapel().at(-1).anzahl === 1 && !stapel().at(-1).stream, 'ein Stapel mit einer Anfrage abgeschickt');
    pruef(await warte(() => sql(`select coalesce(text,'') from material where id=${M}`).includes('P59 Abschrift über den Stapel'), 60000), 'Abschrift kommt aus dem Stapel');
    pruef(sql(`select status || '|' || versuche from job where id=${j1}`) === 'fertig|1', `Job fertig, ein Versuch (${sql(`select status || '|' || versuche from job where id=${j1}`)})`);
    const k = sql(`select modell || '|' || kosten_mikro from ki_nutzung where zweck='mitschrift_stapel' order by id desc limit 1`);
    // Mock: 2000 Tokens rein, 400 raus; Opus 5.5 = 4 $ / 20 $ pro Million → 16 000 Millionstel, halber Preis 8 000
    pruef(k === 'claude-opus-5-5|8000', `als „Stapel“ zum halben Preis verbucht (${k})`);

    console.log('3 Schalter aus → direkt');
    await a.locator('input[name=stapel]').uncheck();
    await a.getByRole('button', { name: 'Key speichern' }).click();
    pruef(await warte(() => (sql(`select wert from einstellung where schluessel='ki_konfig'`) || '').includes('"stapel":false'), 15000), 'gespeichert: Stapel aus');
    const vor2 = stapel().length;
    await new Promise((r) => setTimeout(r, 31000)); // Einstellungen werden 30 Sekunden zwischengespeichert
    const j2 = mitschriftAuftrag();
    pruef(await warte(() => sql(`select status from job where id=${j2}`) === 'fertig', 60000), 'Job fertig');
    pruef(stapel().length === vor2 && sql(`select count(*) from ki_nutzung where zweck='mitschrift'`) === '1', 'direkt gefragt, kein Stapel');

    console.log('4 Übungsset: Lernstoff zwischengespeichert');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/uebungen/neu?fach=mathematik&thema=integralrechnung');
    await s.locator('main form').getByRole('button', { name: 'Übungsset bauen' }).click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 15000 });
    const setId = Number(s.url().split('/').pop());
    await warte(() => sql(`select status from uebungsset where id=${setId}`) !== 'wartet' && sql(`select status from uebungsset where id=${setId}`) !== 'laeuft', 60000);
    const letzt = JSON.parse(fs.readFileSync(__dirname + '/mock-letzt.json', 'utf8'));
    const lang = letzt.texte.length > 6000;
    pruef(lang ? letzt.cache.length === 1 && letzt.cache[0].i === 0 && letzt.cache[0].ttl === '5m' : letzt.cache.length === 0, `Lernstoff ${lang ? 'mit' : 'ohne'} Zwischenspeicher (${JSON.stringify(letzt.cache).slice(0, 120)})`);
    pruef(a.__fehler.length + s.__fehler.length === 0, 'keine Fehler im Browser');
    sql(`delete from uebungsset where id=${setId}`);
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    const [t, m] = altText.split('|');
    sql(`update material set text = ${t ? `'${t.replace(/'/g, "''")}'` : 'null'}, mitschrift = ${m === 't'} where id = ${M}`);
    if (altKonfig) sql(`update einstellung set wert='${altKonfig.replace(/'/g, "''")}' where schluessel='ki_konfig'`);
    else sql(`delete from einstellung where schluessel='ki_konfig'`);
    sql(`delete from protokoll where text like 'KI-Prüflauf%' or text like 'KI-Einstellungen gespeichert%' or text like 'Mitschrift für den Tutor abgeschrieben: Material ${M}'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

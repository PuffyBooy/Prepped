// Matura-Training (Schüler) und Matura-Vorlagen beim Seitenbau (Lehrkraft)
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const MM = __dirname + '/mock-matura.json';

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const A = sql(`select id from "user" where username='schueler.a'`);
  sql(`delete from uebungsset where user_id='${A}' and fokus like 'matura:%'`);
  const vorSeiten = sql(`select coalesce(max(id),0) from stoff_seite`);
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const b = await chromium.launch();
  const fehler = [];
  const bauen = async (s) => {
    await s.getByRole('button', { name: 'Matura-Set bauen' }).click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 10000 });
    const id = Number(/uebungen\/(\d+)/.exec(s.url())[1]);
    let st = '';
    for (let i = 0; i < 30 && st !== 'fertig' && st !== 'fehler'; i++) { await s.waitForTimeout(500); st = sql(`select status from uebungsset where id=${id}`); }
    return { id, st };
  };
  try {
    console.log('1 Mathematik AHS, Teil 1, Analysis');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/uebungen');
    await s.getByRole('link', { name: /Matura-Training/ }).click();
    await s.waitForURL(B + '/uebungen/matura');
    pruef((await s.locator('.matura-fach').count()) === 9, 'neun Fächer zur Auswahl');
    pruef((await s.locator('a[href="https://www.matura.gv.at/"]').count()) === 1, 'Link zu den offiziellen Aufgaben');
    await s.check('#m-bereich input[value="AN"]');
    pruef((await s.locator('form').innerText()).includes('60 Minuten'), 'Zeitvorschlag für den Prüfungsmodus');
    const r1 = await bauen(s);
    pruef(r1.st === 'fertig', 'Set gebaut');
    const f1 = JSON.parse(sql(`select substr(fokus, 8) from uebungsset where id=${r1.id}`));
    pruef(f1.fach === 'mathematik-ahs' && f1.teil === 'teil1' && f1.bereich === 'AN', 'Fokus gespeichert');
    pruef(sql(`select titel||'|'||fach from uebungsset where id=${r1.id}`) === 'Matura: Mathematik (AHS) · Teil 1 (Grundkompetenzen) · Analysis (AN)|mathematik', 'Titel und Fach');
    let t = JSON.parse(fs.readFileSync(MM, 'utf8')).texte;
    pruef(t.includes('Teil-1-Aufgaben') && t.includes('Inhaltsbereich Analysis (AN)') && t.includes('„2 aus 5“'), 'Auftrag: Teil-1-Formate und Inhaltsbereich');
    pruef(t.includes('schreib keine echten Matura-Aufgaben ab') && t.includes('Kein Lernmaterial'), 'Regel: neue Aufgaben, kein Stoff nötig');
    await s.reload();
    pruef((await s.locator('main').innerText()).includes('P47 Welche Aussage stimmt?') && (await s.locator('.bk-richtigfalsch li').count()) === 5, 'Aufgaben im Set (1 aus 6, 2 aus 5)');

    console.log('2 Spanisch, Schreiben, B1, Thema');
    await s.goto(B + '/uebungen/matura');
    await s.locator('.matura-fach', { hasText: 'Spanisch' }).click();
    await s.check('#m-teil input[value="schreiben"]');
    pruef((await s.locator('#m-niveau input:checked').inputValue()) === 'B1', 'Niveau B1 vorgewählt');
    await s.fill('#m-thema', 'Vacaciones');
    const r2 = await bauen(s);
    t = JSON.parse(fs.readFileSync(MM, 'utf8')).texte;
    pruef(r2.st === 'fertig' && t.includes('Sprachniveau: B1') && t.includes('Vacaciones') && t.includes('Erfüllung der Aufgabenstellung') && t.includes('sprache „Spanisch“'), 'Auftrag: Schreiben auf Spanisch, B1, Thema, Kriterien');

    console.log('3 Mündliche Matura');
    await s.goto(B + '/uebungen/matura');
    await s.locator('.matura-fach', { hasText: 'Mündliche Matura' }).click();
    pruef(await s.getByRole('button', { name: 'Matura-Set bauen' }).isDisabled(), 'ohne Fach und Themenbereich gesperrt');
    await s.fill('#m-thema', 'Biologie: Genetik');
    const r3 = await bauen(s);
    t = JSON.parse(fs.readFileSync(MM, 'utf8')).texte;
    pruef(r3.st === 'fertig' && sql(`select fach from uebungsset where id=${r3.id}`) === 'biologie' && t.includes('Biologie: Genetik') && t.includes('Reproduktion'), 'Fach „biologie“, Anforderungsbereiche im Auftrag');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('main').innerText()).includes('Matura: Mündliche Matura (jedes Fach) · Themenbereich · Biologie: Genetik'), 'in „Meine Übungssets“');
    fehler.push(...s.__fehler);

    console.log('4 Lehrkraft: Vorlage „Offizielle Matura-Aufgaben übernehmen“');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/unterricht/stoff/thema/mathematik/lineare-funktionen');
    await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
    const opts = await l.locator('#ki-vorlage option').allInnerTexts();
    pruef(opts.includes('Offizielle Matura-Aufgaben übernehmen') && opts.includes('Matura-Training (neue Aufgaben)'), 'beide Matura-Vorlagen wählbar');
    await l.selectOption('#ki-vorlage', 'matura_original');
    await l.locator('.material-wahl label').first().locator('input').check();
    await l.getByRole('button', { name: '✨ Seite bauen lassen' }).click();
    let st = '';
    for (let i = 0; i < 30 && !['uebernommen', 'fehler'].includes(st); i++) { await l.waitForTimeout(500); st = sql(`select status from ki_auftrag where thema_id='mathematik/lineare-funktionen' and vorlage='matura_original' order by id desc limit 1`); }
    const letzt = JSON.parse(fs.readFileSync(__dirname + '/mock-letzt.json', 'utf8')).texte;
    pruef(st === 'uebernommen' && letzt.includes('offizielle Matura-Klausur') && letzt.includes('2 aus 5 als richtigfalsch'), 'Seite gebaut, Auftrag: originalgetreu übernehmen');
    fehler.push(...l.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from uebungsset where user_id='${A}' and fokus like 'matura:%'; delete from ki_auftrag where vorlage like 'matura%'; delete from stoff_seite where id > ${vorSeiten}; delete from ki_nutzung where id > ${vorKosten}`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

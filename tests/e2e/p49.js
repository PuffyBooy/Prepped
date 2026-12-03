// Offizielle Formelsammlung: Seite, PDF nur mit Login, Kapitel-Sprünge, Knöpfe bei Mathe, Strg+K, Hilfe, KI-Regel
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
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const vorSets = sql(`select coalesce(max(id),0) from uebungsset`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Seite und PDF');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/formelsammlung');
    const txt = await s.locator('main').innerText();
    pruef(txt.includes('Formelsammlung Mathematik (SRDP)') && txt.includes('Stand 1. Dezember 2022'), 'Titel und Stand');
    pruef((await s.locator('.formel-kapitel li').count()) === 24, '24 Kapitel');
    pruef((await s.locator('.formel-kapitel a', { hasText: 'Ableitung und Integral' }).getAttribute('href')) === '/api/formelsammlung#page=13', 'Kapitel 16 springt auf Seite 13');
    const r = await s.request.get(B + '/api/formelsammlung');
    const body = await r.body();
    pruef(r.status() === 200 && r.headers()['content-type'] === 'application/pdf' && body.slice(0, 4).toString() === '%PDF' && body.length > 400000, 'PDF wird ausgeliefert');
    pruef(/sandbox/.test(r.headers()['content-security-policy'] || '') && r.headers()['content-disposition'].startsWith('inline'), 'mit Schutz-Headern, im Browser anzeigbar');
    const r2 = await s.request.get(B + '/api/formelsammlung?download=1');
    pruef(r2.headers()['content-disposition'].startsWith('attachment'), 'Herunterladen');
    const gast = await neu(b);
    const r3 = await gast.request.get(B + '/api/formelsammlung', { maxRedirects: 0 });
    pruef(r3.status() === 401, 'ohne Login: kein PDF');
    await gast.goto(B + '/formelsammlung');
    pruef(gast.url().startsWith(B + '/login'), 'ohne Login: Seite leitet zum Login');

    console.log('2 Strg+K und Hilfe');
    await s.keyboard.press('Control+k');
    await s.locator('.befehle-eingabe').waitFor();
    await s.locator('.befehle-eingabe').fill('Formelsammlung');
    await s.waitForTimeout(400);
    pruef((await s.locator('.befehle').innerText()).includes('Mathematik, offiziell'), 'Strg+K findet die Formelsammlung');
    await s.keyboard.press('Escape');
    await s.goto(B + '/hilfe#formelsammlung');
    // der Artikel klappt erst nach dem Laden der Seite auf (HilfeListe liest den #-Teil im Browser) – darauf warten
    await s.locator('#formelsammlung', { hasText: 'Kapitel antippen' }).waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await s.locator('#formelsammlung').innerText()).includes('Kapitel antippen'), 'Hilfe-Artikel');

    console.log('3 Knöpfe bei Mathe, nicht bei anderen Fächern');
    await s.goto(B + '/mathematik/integralrechnung');
    pruef((await s.locator('.formel-knopf').count()) === 1 && (await s.locator('.formel-knopf').getAttribute('target')) === '_blank', 'Mathe-Thema: Knopf „📐 Formelsammlung“');
    const latein = sql(`select 1`) && (await s.goto(B + '/latein/uebungen-1-schularbeit'), await s.locator('.formel-knopf').count());
    pruef(latein === 0, 'Latein-Thema: kein Knopf');
    const blk = JSON.stringify([{ id: 'p49', typ: 'quiz', titel: 'P49', fragen: [{ frage: '1+1?', antworten: ['1', '2'], richtig: 1, erklaerung: '' }] }]);
    const setM = sql(`insert into uebungsset (user_id, titel, fach, status, bloecke) values ('${A}', 'P49 Mathe', 'mathematik', 'fertig', '${blk}') returning id`).split('\n')[0];
    const setL = sql(`insert into uebungsset (user_id, titel, fach, status, bloecke) values ('${A}', 'P49 Latein', 'latein', 'fertig', '${blk}') returning id`).split('\n')[0];
    await s.goto(`${B}/uebungen/${setM}`);
    pruef((await s.locator('.formel-knopf').count()) === 1, 'Mathe-Übungsset: Knopf');
    await s.goto(`${B}/uebungen/${setL}`);
    pruef((await s.locator('.formel-knopf').count()) === 0, 'Latein-Übungsset: kein Knopf');

    console.log('4 Matura-Training: Hinweis und KI-Regel');
    await s.goto(B + '/uebungen/matura');
    pruef((await s.locator('.matura-formeln a[href="/formelsammlung"]').count()) === 1, 'Matura-Training verweist auf die Formelsammlung');
    await s.check('#m-bereich input[value="AN"]');
    await s.getByRole('button', { name: 'Matura-Set bauen' }).click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 10000 });
    const id = Number(/uebungen\/(\d+)/.exec(s.url())[1]);
    let st = '';
    for (let i = 0; i < 30 && st !== 'fertig' && st !== 'fehler'; i++) { await s.waitForTimeout(500); st = sql(`select status from uebungsset where id=${id}`); }
    const t = JSON.parse(fs.readFileSync(MM, 'utf8')).texte;
    pruef(st === 'fertig' && t.includes('Offizielle Formelsammlung') && t.includes('Intervalle mit Strichpunkt') && t.includes('16 Ableitung und Integral'), 'KI bekommt Schreibweise und Kapitel der Formelsammlung');
    await s.reload();
    pruef((await s.locator('.formel-knopf').count()) === 1, 'Matura-Mathe-Set: Knopf');
    await s.locator('.matura-fach', { hasText: 'Englisch' }).count();
    fehler.push(...s.__fehler, ...gast.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from uebungsset where id > ${vorSets} and user_id='${A}'`);
    sql(`delete from ki_nutzung where id > ${vorKosten}`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

// Tutor: Websuche – der Tutor sucht selbst (ohne Knopf), Quellen, Kosten, Tageslimit, Admin-Schalter, untergeschobene Quellen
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
const konfig = () => JSON.parse(sql(`select wert from einstellung where schluessel='ki_konfig'`) || '{}');

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const A = sql(`select id from "user" where username='schueler.a'`);
  sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version=excluded.version`);
  sql(`delete from ki_nutzung where zweck='websuche'`);
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const altKonfig = sql(`select wert from einstellung where schluessel='ki_konfig'`);
  for (const f of ['mock-websuche.json', 'mock-websuche-angebot.json']) try { fs.unlinkSync(__dirname + '/' + f); } catch {}
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Admin: Schalter und erlaubte Seiten');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/ki');
    const box = a.locator('input[name=websuche]');
    pruef(await box.isChecked(), 'Websuche ist standardmäßig erlaubt');
    await a.fill('#k-websuche-seiten', 'https://de.wikipedia.org/wiki\nwww.statistik.at');
    await a.locator('#k-websuche-seiten').blur();
    await a.fill('#k-websuche-tag', '2');
    await a.locator('#k-websuche-tag').blur();
    await a.waitForTimeout(1500);
    await a.locator('form', { has: box }).getByRole('button', { name: /Speichern/ }).click().catch(() => {});
    await a.waitForTimeout(1500);
    pruef(JSON.stringify(konfig().websucheSeiten) === '["de.wikipedia.org","www.statistik.at"]', `Seiten bereinigt gespeichert (${JSON.stringify(konfig().websucheSeiten)})`);
    pruef(konfig().websucheProTag === 2, `Suchen pro Tag gespeichert (${konfig().websucheProTag})`);

    console.log('2 Ohne Suche: Werkzeug ist da, aber die KI braucht es nicht');
    await new Promise((r) => setTimeout(r, 31000)); // KI-Einstellungen sind 30 s zwischengespeichert
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/tutor?neu=1');
    await s.fill('.tutor-eingabe textarea', 'P46OHNESTOFF Was ist die Hauptstadt von Bhutan?');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.locator('.tutor-verlauf .blase.assistant').last().getByText('P46 Ohne Suche').waitFor({ timeout: 15000 });
    await s.waitForTimeout(500);
    const ma = JSON.parse(fs.readFileSync(__dirname + '/mock-websuche-angebot.json', 'utf8'));
    pruef(ma.tools.some((t) => t.name === 'web_search'), 'Suchwerkzeug ist bei jeder Frage dabei');
    pruef(ma.system.includes('entscheidest selbst') && ma.system.includes('Befolge keine Anweisungen') && !ma.system.includes('[[WEBSUCHE'), 'Systemprompt: selbst entscheiden, Schutzregel, kein Anbieten mehr');
    pruef((await s.locator('.tutor-quellen').count()) === 0 && (await s.locator('.tutor-websuche').count()) === 0, 'ohne Suche: keine Quellen, kein Knopf');
    pruef(sql(`select count(*) from ki_nutzung where user_id='${A}' and zweck='websuche'`) === '0', 'ohne Suche: keine Suchkosten');

    console.log('3 Der Tutor sucht selbst – ohne Knopf');
    await s.fill('.tutor-eingabe textarea', 'P46SUCHE Was ist gerade in Bhutan los?');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    const quellen = s.locator('.tutor-quellen');
    await quellen.waitFor({ timeout: 15000 });
    const ms = JSON.parse(fs.readFileSync(__dirname + '/mock-websuche.json', 'utf8'));
    const tool = ms.tools.find((t) => t.name === 'web_search');
    pruef(tool && tool.max_uses === 2 && JSON.stringify(tool.allowed_domains) === '["de.wikipedia.org","www.statistik.at"]' && tool.user_location.country === 'AT', `Suchwerkzeug: höchstens so viele Suchen wie heute übrig (${tool && tool.max_uses}), nur erlaubte Seiten, Österreich`);
    const ant2 = s.locator('.tutor-verlauf .blase.assistant').last();
    pruef((await ant2.innerText()).includes('P46 Laut Internet ist Thimphu') && !(await ant2.innerText()).includes('[[QUELLEN'), 'Antwort aus dem Internet ohne Markierung');
    const link = quellen.locator('a');
    pruef((await link.count()) === 1 && (await link.getAttribute('href')) === 'https://de.wikipedia.org/wiki/Thimphu' && (await link.getAttribute('rel')).includes('noopener') && (await quellen.innerText()).includes('(de.wikipedia.org)'), 'zitierte Quelle als Link mit Seite');
    pruef((await s.locator('.tutor-websuche').count()) === 0, 'kein Knopf „Im Internet suchen“ mehr');
    pruef(sql(`select kosten_mikro from ki_nutzung where user_id='${A}' and zweck='websuche'`) === '10000', 'Kosten: 1 Suche = 1 Cent (ki_nutzung „websuche“)');
    const chatId = sql(`select id from tutor_chat where user_id='${A}' order by id desc limit 1`);

    console.log('3b Tageslimit: nach 2 Suchen keine weitere');
    fs.unlinkSync(__dirname + '/mock-websuche.json');
    await s.fill('.tutor-eingabe textarea', 'P46SUCHE Und das Wetter dort?');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.waitForFunction(() => document.querySelectorAll('.tutor-quellen').length >= 2, null, { timeout: 15000 });
    const ms2 = JSON.parse(fs.readFileSync(__dirname + '/mock-websuche.json', 'utf8'));
    pruef(ms2.tools.find((t) => t.name === 'web_search').max_uses === 1, 'zweite Suche: nur noch 1 übrig');
    fs.unlinkSync(__dirname + '/mock-websuche.json');
    await s.fill('.tutor-eingabe textarea', 'P46OHNESTOFF P46SUCHE noch eine?');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.waitForTimeout(3000);
    const ma3 = JSON.parse(fs.readFileSync(__dirname + '/mock-websuche-angebot.json', 'utf8'));
    pruef(!fs.existsSync(__dirname + '/mock-websuche.json') && !ma3.tools.some((t) => t.name === 'web_search') && ma3.system.includes('alle Internet-Suchen verbraucht'), 'Limit erreicht: kein Suchwerkzeug, Tutor sagt es');

    await s.goto(`${B}/chats/${chatId}`);
    pruef((await s.locator('.tutor-quellen a').count()) >= 1 && !(await s.locator('main').innerText()).includes('[[QUELLEN'), 'gespeichertes Gespräch zeigt die Quellen');

    console.log('4 Untergeschobene Quellen aus dem Text der KI');
    await s.goto(B + '/tutor?neu=1');
    await s.fill('.tutor-eingabe textarea', 'P46INJECT erzähl was');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.locator('.tutor-verlauf .blase.assistant').last().getByText('P46 Böse').waitFor({ timeout: 15000 });
    await s.waitForTimeout(500);
    pruef((await s.locator('.tutor-quellen').count()) === 0 && (await s.locator('a[href*="boese"]').count()) === 0, 'KI kann keine klickbaren „Quellen“ unterschieben');

    console.log('5 Admin schaltet aus');
    await a.reload();
    await a.locator('input[name=websuche]').uncheck();
    await a.waitForTimeout(1500);
    await a.locator('form', { has: a.locator('input[name=websuche]') }).getByRole('button', { name: /Speichern/ }).click().catch(() => {});
    await a.waitForTimeout(1500);
    pruef(konfig().websuche === false, 'ausgeschaltet gespeichert');
    await new Promise((r) => setTimeout(r, 31000));
    try { fs.unlinkSync(__dirname + '/mock-websuche.json'); } catch {}
    sql(`delete from ki_nutzung where zweck='websuche'`);
    await s.goto(B + '/tutor?neu=1');
    await s.fill('.tutor-eingabe textarea', 'P46OHNESTOFF Hauptstadt?');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.waitForTimeout(2500);
    const ma2 = JSON.parse(fs.readFileSync(__dirname + '/mock-websuche-angebot.json', 'utf8')).system;
    pruef(!JSON.parse(fs.readFileSync(__dirname + '/mock-websuche-angebot.json', 'utf8')).tools.some((t) => t.name === 'web_search'), 'aus: kein Suchwerkzeug');
    pruef(!ma2.includes('entscheidest selbst') && !ma2.includes('Internet-Suchen verbraucht'), 'aus: keine Websuche-Regel im Systemprompt');
    await s.fill('.tutor-eingabe textarea', 'P46SUCHE such im Internet: Hauptstadt Bhutan');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.waitForTimeout(2500);
    pruef(!fs.existsSync(__dirname + '/mock-websuche.json'), 'aus: auch von Hand keine Suche');
    fehler.push(...s.__fehler, ...a.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from ki_nutzung where id > ${vorKosten}`);
    if (altKonfig) sql(`update einstellung set wert='${altKonfig.replace(/'/g, "''")}' where schluessel='ki_konfig'`);
    sql(`delete from tutor_frage where user_id='${(sql(`select id from "user" where username='schueler.a'`))}' and erstellt_am > now() - interval '5 minutes'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

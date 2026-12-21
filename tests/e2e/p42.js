// Hilfe-Paket: Hilfe-Seite, Strg+K, Tutor kennt Prepped, Was ist neu, Kurz-Touren, ⓘ, Willkommens-Mail, Beispielkurs, Vorschau
const REPO = require('path').resolve(__dirname, '../..');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const MOCK = __dirname + '/mock-tutor.json';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b, opt = { viewport: { width: 1200, height: 900 } }) { const c = await b.newContext(opt); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(500); return p; }

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`insert into ki_einwilligung (user_id, version) select id, '2026-12-03' from "user" where username='schueler.a' on conflict (user_id) do update set version=excluded.version`);
  const alt = sql(`select username||'|'||created_at||'|'||coalesce(neuigkeiten_gesehen_am::text,'')||'|'||hinweise_gesehen::text from "user" where username in ('schueler.a','schueler.c','lehrerin')`);
  sql(`delete from demo_welt where beispiel and lehrer_id=(select id from "user" where username='lehrerin')`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Hilfe-Seite');
    const g = await neu(b);
    await g.goto(B + '/hilfe');
    pruef(g.url() === B + '/hilfe', 'ohne Login erreichbar');
    let txt = await g.locator('main').innerText();
    pruef(txt.includes('Für Schüler:innen') && txt.includes('Für Lehrkräfte') && !txt.includes('KI einrichten'), 'ohne Login: Schüler- und Lehrkraft-Anleitungen, keine Admin-Anleitungen');
    await g.fill('#hilfe-suche', 'kalender abo');
    pruef((await g.locator('.hilfe-karte').count()) === 1 && (await g.locator('.hilfe-karte h3').innerText()) === 'Prüfungen im Handy-Kalender', 'Suche findet „Prüfungen im Handy-Kalender“');
    await g.fill('#hilfe-suche', 'xyzunbekannt');
    pruef((await g.locator('main').innerText()).includes('Dazu gibt es noch keine Anleitung'), 'nichts gefunden: Hinweis auf Tutor');
    pruef((await g.locator('.o-fuss-spalten a[href="/hilfe"]').count()) === 1, 'Fußzeile verlinkt die Hilfe');
    await g.context().close();

    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/hilfe');
    txt = await s.locator('main').innerText();
    pruef(txt.includes('Aufgabenblätter abhaken') && !txt.includes('Kurs anlegen und Schüler'), 'Schülerin sieht nur Schüler-Anleitungen');
    await s.goto(B + '/hilfe#tutor');
    pruef(await s.locator('#tutor:target').count() === 1, 'Sprung zu einer Anleitung (#tutor)');
    await s.keyboard.press('Control+k');
    await s.locator('.befehle-eingabe').waitFor();
    await s.locator('.befehle-eingabe').fill('Handy-Kalender');
    await s.waitForTimeout(400);
    pruef((await s.locator('.befehle').innerText()).includes('Prüfungen im Handy-Kalender'), 'Strg+K findet die Anleitung');
    await s.keyboard.press('Escape');

    console.log('2 Tutor kennt Prepped');
    sql(`delete from rate_limit`);
    await s.goto(B + '/tutor?neu=1');
    await s.fill('.tutor-eingabe textarea', 'P42LINK Wo finde ich meine Abgaben?');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.locator('.tutor-verlauf').getByText('Gewinnspiel').waitFor({ timeout: 15000 });
    const sys = JSON.parse(fs.readFileSync(MOCK, 'utf8')).systemText;
    pruef(sys.includes('So funktioniert Prepped') && sys.includes('/hilfe#abgaben') && sys.includes('Aufgabenblatt als Teams-Aufgabe'), 'Anleitung im Systemprompt des Tutors');
    const ant = s.locator('.tutor-verlauf .blase.assistant').last();
    pruef((await ant.locator('a[href="/abgaben"]').count()) === 1 && (await ant.locator('a[href="/hilfe#abgaben"]').count()) === 1, 'interne Links in der Antwort sind anklickbar');
    pruef((await ant.locator('a[href*="boese"]').count()) === 0 && (await ant.innerText()).includes('https://boese.example/x'), 'fremder Link bleibt Text');
    await ant.locator('a[href="/abgaben"]').click();
    await s.waitForURL(B + '/abgaben');
    pruef(true, 'Klick führt zur Seite (im selben Tab)');

    console.log('3 Was ist neu?');
    sql(`update "user" set created_at='2026-11-01', neuigkeiten_gesehen_am=null where username='schueler.a'`);
    await s.goto(B + '/');
    const neuK = s.locator('section[aria-label="Was ist neu?"]');
    pruef(await neuK.isVisible(), 'Kasten „Neu bei Prepped“ für bestehende Accounts');
    txt = await neuK.innerText();
    pruef(txt.includes('Tutor sucht selbst im Internet') && txt.includes('Tipps, Foto-Check') && !txt.includes('Teams') && !txt.includes('Schreibaufgaben und Funktionen'), 'Schülerin: nur Neuigkeiten für Schüler:innen');
    await neuK.getByRole('button', { name: 'Alles klar' }).click();
    await s.waitForTimeout(800);
    await s.reload();
    pruef((await s.locator('section[aria-label="Was ist neu?"]').count()) === 0 && sql(`select neuigkeiten_gesehen_am is not null from "user" where username='schueler.a'`) === 't', '„Alles klar“: weg, auch nach Neuladen');
    sql(`update "user" set created_at=now(), neuigkeiten_gesehen_am=null where username='schueler.c'`);
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    pruef((await c.locator('section[aria-label="Was ist neu?"]').count()) === 0, 'ganz neuer Account: keine Neuigkeiten');

    console.log('4 Kurz-Touren');
    await s.goto(B + '/tutor');
    pruef((await s.locator('.tour').count()) === 0, 'bestehender Account: keine Kurz-Tour');
    sql(`update "user" set hinweise_gesehen='[]' where username='schueler.c'`);
    await c.goto(B + '/tutor');
    await c.locator('.tour-karte').waitFor();
    pruef((await c.locator('#tour-titel').innerText()) === 'Deine Gespräche', 'neuer Account: Tutor-Kurz-Tour');
    await c.locator('.tour-karte').getByRole('button', { name: 'Weiter' }).click();
    await c.locator('.tour-karte').getByRole('button', { name: 'Weiter' }).click();
    await c.getByRole('button', { name: 'Verstanden' }).click();
    await c.waitForTimeout(700);
    pruef(sql(`select hinweise_gesehen ? 'tutor' from "user" where username='schueler.c'`) === 't', 'als gesehen gespeichert');
    await c.reload();
    await c.waitForTimeout(600);
    pruef((await c.locator('.tour').count()) === 0, 'kommt nicht wieder');
    await c.goto(B + '/uebungen/fehlerheft');
    await c.locator('.tour-karte').waitFor();
    pruef(!(await c.locator('.tour-karte').innerText()).includes('1 von 1') && (await c.getByRole('button', { name: 'Verstanden' }).count()) === 1, 'Ein-Schritt-Tour ohne Zähler');
    await c.keyboard.press('Escape');
    await c.waitForTimeout(500);
    pruef(sql(`select hinweise_gesehen ? 'fehlerheft' from "user" where username='schueler.c'`) === 't', 'Esc zählt als gesehen');
    fehler.push(...c.__fehler);
    await c.context().close();

    console.log('5 ⓘ-Erklärungen');
    await s.goto(B + '/uebungen/neu');
    await s.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    const info = s.locator('label[for="u-schwer"] .info-knopf');
    await info.click();
    pruef((await s.locator('.info-text').innerText()).includes('Gemischt'), 'ⓘ bei „Schwierigkeit“ erklärt die Stufen');
    await s.keyboard.press('Escape');
    pruef((await s.locator('.info-text').count()) === 0, 'Esc schließt');
    await info.click();
    await s.locator('main h1').click();
    pruef((await s.locator('.info-text').count()) === 0, 'Klick daneben schließt');
    fehler.push(...s.__fehler);

    console.log('6 Willkommens-Mail');
    const m = JSON.parse(execFileSync('npx', ['tsx', __dirname + '/mail42.ts'], { cwd: REPO }).toString());
    pruef(m.s.includes('Foto vom Stoff machen') && m.s.includes('Prüfung eintragen') && m.s.includes('Den Tutor fragen') && m.html, 'Schüler-Mail mit drei ersten Schritten');
    pruef(m.l.includes('Kurs anlegen') && m.l.includes('Material hochladen') && !m.l.includes('Foto vom Stoff machen'), 'Lehrkraft-Mail mit eigenen Schritten');
    pruef(m.z.includes('Passwort festlegen') && m.z.includes('Angelegt von'), 'Zugangs-Mail (Account von der Lehrkraft): Passwort festlegen');

    console.log('7 Beispielkurs');
    sql(`update "user" set hinweise_gesehen='["*"]' where username='lehrerin'`);
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const welten = sql(`select count(*) from demo_welt where not beispiel`);
    await l.goto(B + '/unterricht');
    await l.getByRole('button', { name: 'Beispielkurs anlegen' }).click();
    await l.waitForURL(/\/unterricht\/kurs\/\d+$/);
    const kid = l.url().split('/').pop();
    txt = await l.locator('main').innerText();
    pruef(txt.includes('Beispielkurs') && txt.includes('die Schüler:innen sind erfunden'), `Beispielkurs angelegt (Kurs ${kid}) mit Hinweis`);
    pruef(txt.includes('8 Schüler') && txt.includes('Hausübung 1') && txt.includes('Hausübung 2'), '8 erfundene Schüler:innen, zwei Aufgabenblätter');
    pruef(sql(`select count(*) from account a join "user" u on u.id=a.user_id where u.demo_welt=(select demo_welt from kurs where id=${kid})`) === '0', 'erfundene Accounts haben kein Passwort');
    pruef(sql(`select count(*) from demo_welt where not beispiel`) === welten, 'zählt nicht als Demo');
    const blatt2 = sql(`select id from aufgabenblatt where kurs_id=${kid} and titel='Hausübung 2'`);
    await l.goto(`${B}/unterricht/blatt/${blatt2}`);
    pruef((await l.locator('main').innerText()).includes('Wie kommt man bei diesem Beispiel'), 'Blatt mit Abgaben und einer Frage');
    await l.goto(B + '/unterricht');
    pruef((await l.getByRole('button', { name: 'Beispielkurs anlegen' }).count()) === 0, 'nur ein Beispielkurs je Lehrkraft');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/kurse');
    pruef(!(await a.locator('main').innerText()).includes('Beispielkurs'), 'nicht in der Admin-Kursliste');
    await a.context().close();

    console.log('8 So sieht\'s die Klasse');
    await l.goto(`${B}/unterricht/kurs/${kid}`);
    await l.getByRole('link', { name: "So sieht's die Klasse" }).click();
    await l.waitForURL(/\/vorschau$/);
    txt = await l.locator('main').innerText();
    pruef(txt.includes('Vorschau') && txt.includes('Im Unterricht') && (await l.locator('.themen-zeile').count()) > 0, 'Vorschau: Im Unterricht mit dem zugewiesenen Stoff');
    pruef(txt.includes('Hausübung 2') && /0 \/ \d+/.test(txt) && txt.includes('Willkommen im Beispielkurs'), 'Abgaben (aus Schülersicht) und Mitteilung');
    const echt = sql(`select k.id from kurs k join kurs_lehrkraft kl on kl.kurs_id=k.id join "user" u on u.id=kl.user_id where u.username='lehrerin' and k.demo_welt is null limit 1`);
    await l.goto(`${B}/unterricht/kurs/${echt}/vorschau`);
    pruef((await l.locator('main h1').innerText()).length > 0 && (await l.locator('.im-unterricht').count()) === 1, 'Vorschau auch für einen echten Kurs');
    const fremd = sql(`select k.id from kurs k where k.demo_welt is null and not exists (select 1 from kurs_lehrkraft kl join "user" u on u.id=kl.user_id where kl.kurs_id=k.id and u.username='lehrerin') limit 1`);
    if (fremd) {
      const r = await l.goto(`${B}/unterricht/kurs/${fremd}/vorschau`);
      pruef(r.status() === 404, 'fremder Kurs: 404');
    }

    console.log('9 Beispielkurs löschen');
    await l.goto(`${B}/unterricht/kurs/${kid}`);
    await l.getByRole('button', { name: 'Beispielkurs löschen' }).click();
    await l.waitForURL(B + '/unterricht');
    pruef(sql(`select count(*) from kurs where id=${kid}`) === '0' && sql(`select count(*) from "user" where username like 'beispiel-%'`) === '0', 'Kurs und erfundene Schüler:innen weg');
    pruef((await l.getByRole('button', { name: 'Beispielkurs anlegen' }).count()) === 1, 'kann neu angelegt werden');
    fehler.push(...l.__fehler);
    pruef(fehler.length === 0, 'keine JS-Fehler ' + fehler.join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    for (const z of alt.split('\n')) {
      const [n, erst, neuG, h] = z.split('|');
      sql(`update "user" set created_at='${erst}', neuigkeiten_gesehen_am=${neuG ? `'${neuG}'` : 'null'}, hinweise_gesehen='${h}' where username='${n}'`);
    }
    sql(`delete from demo_welt where beispiel and lehrer_id=(select id from "user" where username='lehrerin')`);
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

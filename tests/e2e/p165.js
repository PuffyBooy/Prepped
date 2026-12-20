// Probe-Matura auf Zeit mit Benotung (Schalter „probe_matura“; lib/probe-matura.ts, app/uebungen/probe-matura/…,
//   Mock: tests/e2e/mock.js „P165“ – Teil 1: Quiz 3 + richtig/falsch 3 = 6 Punkte, Teil 2: Rechnen 2 + offene Frage 4 = 6)
// 1 Sperre: schueler.a mit mind14 = null → freundlicher Hinweis statt Formular (kiSperreStreng)
// 2 Start (mind14 = true): Einstieg auf /uebungen und im Matura-Training; Mathematik AHS, „kurze Probe“ (90 min),
//   Schlüssel 32/27/22/17 von 36 mit Quelle; die KI baut Teil 1 (8 Aufgaben verlangt) und Teil 2 (2 Aufgaben verlangt)
// 3 Durchführung: Uhr, Teil-Reiter, Antworten in Teil 1, Zwischenspeichern
// 4 Pause: Uhr steht, Hinweis „keine Pause“, Aufgaben weg; Weiter schiebt die Startzeit um die Pause nach hinten
// 5 Neuladen behält Antworten und den offenen Teil; Teil 2 beantworten
// 6 Abgabe: Teil 1 4/6 → 16 von 24, Teil 2 3/6 (offene Antwort 3 von 9 → 1 von 4) → 6 von 12, zusammen 22 von 36 →
//   Befriedigend genau an der Grenze (ab 22); Bereiche, die danebengingen; Fehlerheft-Einträge; Liste mit Note
// 7 „Nochmal mit neuen Aufgaben“, Handy-Breite (390 px), dunkel
// 8 Schalter aus: keine Seite, kein Einstieg, kein Link im Matura-Training
// Screenshots nach tests/e2e/shots/p165-*.png. Am Ende: Probe-Maturen, Fehlerheft-Einträge, KI-Kosten weg, mind14 und
// Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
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
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const SHOTS = __dirname + '/shots';
const shot = async (p, name, voll = false) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/p165-${name}.png`, fullPage: voll }); };

const K = 'probe_matura';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const A = sql(`select id from "user" where username = 'schueler.a'`);
const MIND14_VORHER = sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`);
const EINWILLIGUNG_DA = sql(`select count(*) from ki_einwilligung where user_id = '${A}'`) !== '0';
const MOCK = __dirname + '/mock-p165.json';
const mock = () => { try { return JSON.parse(fs.readFileSync(MOCK, 'utf8')); } catch { return {}; } };

function aufraeumen() {
  sql(`delete from fehlerheft where user_id = '${A}' and (frage like '%P165%' or quelle in (select 'set:' || set_id from probeschularbeit where user_id = '${A}' and art = 'matura'));
    delete from uebungsset where id in (select set_id from probeschularbeit where user_id = '${A}' and art = 'matura');
    delete from ki_nutzung where user_id = '${A}' and zweck like 'probe_matura%';
    delete from rate_limit; delete from login_fehlversuch`);
  try { fs.unlinkSync(MOCK); } catch {}
}

/** Stufe des Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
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

const uhrSek = async (p) => {
  const t = await text(p.locator('[data-test="pm-uhr"]'));
  const z = (t.match(/(\d+(?::\d\d)+)/) || [])[1] || '';
  return z.split(':').reduce((s, x) => s * 60 + Number(x), 0);
};
const frage = (p, n) => p.locator('.bk-quiz li', { hasText: `P165 Frage ${n}` });
const aussage = (p, n) => p.locator('.bk-richtigfalsch li', { hasText: `P165 Aussage ${n}` });

(async () => {
  aufraeumen();
  sql(`update "user" set mind14 = null where id = '${A}'`);
  if (!EINWILLIGUNG_DA) sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03')`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Sperre: Alter nicht angegeben');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + '/uebungen/probe-matura');
    const sperre = await text(s.locator('[data-test="pm-gesperrt"]'));
    pruef(sperre.includes('ab 14') && sperre.includes('Eltern'), `mind14 = null: freundlicher Hinweis („${sperre.slice(0, 70)}…“)`);
    pruef((await s.locator('[data-test="pm-start"]').count()) === 0, 'mind14 = null: kein Formular');

    console.log('2 Start: Mathematik AHS, kurze Probe');
    sql(`update "user" set mind14 = true where id = '${A}'`);
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test="einstieg-probe-matura"]').count()) === 0, 'Einstieg nur noch über das Matura-Training (Welle 1, 20.12.)');
    await s.goto(B + '/uebungen/matura');
    const mtLink = s.locator('[data-test="matura-probe-matura"] a[href="/uebungen/probe-matura"]');
    pruef((await mtLink.count()) === 1 || (await s.locator('[data-abgeschaltet]').count()) === 1, 'Link im Matura-Training (wenn es an ist)');
    await s.goto(B + '/uebungen/probe-matura');
    const form = s.locator('[data-test="pm-start"]');
    await form.waitFor({ timeout: 10000 });
    pruef((await s.locator('#pm-fach').inputValue()) === 'mathematik-ahs', 'Mathematik (AHS) vorausgewählt');
    pruef((await text(form.locator('[data-umfang="ganz"]'))).includes('270 min'), 'ganze Matura: 270 Minuten');
    await form.locator('[data-umfang="kurz"]').click();
    pruef((await form.locator('[data-umfang="kurz"]').getAttribute('aria-pressed')) === 'true' && (await text(form.locator('[data-umfang="kurz"]'))).includes('90 min · 10 Aufgaben'), 'kurze Probe: 90 Minuten, 10 Aufgaben');
    await form.locator('[data-test="pm-schluessel"] summary').click();
    const sch = await text(form.locator('[data-test="pm-schluessel"]'));
    pruef(sch.includes('offiziell') && sch.includes('32–36 Punkte') && sch.includes('22–26,5 Punkte') && sch.includes('unter 17 Punkten'), 'Schlüssel 32/27/22/17 von 36');
    pruef(sch.includes('matura.gv.at') && sch.includes('Best-of'), 'Schlüssel mit Quelle und Best-of-Regel');
    await s.evaluate(() => window.scrollTo(0, 0));
    await s.waitForTimeout(300);
    await shot(s, 'start', true);
    await form.getByRole('button', { name: 'Probe-Matura erstellen' }).click();
    await s.waitForURL(/\/uebungen\/probe-matura\/\d+$/, { timeout: 20000 });
    const PID = s.url().split('/').pop();
    const SET = sql(`select set_id from probeschularbeit where id = ${PID}`);
    pruef(sql(`select art || ':' || matura_fach || ':' || minuten from probeschularbeit where id = ${PID}`) === 'matura:mathematik-ahs:90', 'gespeichert als probeschularbeit art „matura“, mathematik-ahs, 90 min');
    pruef(await warte(async () => (await s.locator('[data-test="pm-bereit"]').count()) === 1, 90000), 'Die KI hat die Probe-Matura gebaut');
    const bereit = await text(s.locator('[data-test="pm-bereit"]'));
    pruef(bereit.includes('4 Aufgaben · 90 min') && bereit.includes('Teil 1') && bereit.includes('Teil 2'), `4 Aufgaben in Teil 1 und Teil 2 (${bereit.slice(0, 90)})`);
    pruef(!bereit.includes('P165 nicht erlaubt'), 'Lernkarten zählen nicht als Aufgabe');
    const m = mock();
    pruef(m.teil1 && m.teil1.includes('Genau 8 Aufgaben') && m.teil1.includes('Kurze Probe') && m.teil1.includes('Grundkompetenz'), 'Auftrag Teil 1: 8 Aufgaben, kurze Probe, Grundkompetenzen');
    pruef(m.teil2 && m.teil2.includes('Genau 2 Aufgaben') && m.teil2.includes('Teil-2-Aufgaben') && m.teil2.includes('keine echten Matura-Aufgaben ab'), 'Auftrag Teil 2: 2 Aufgaben, neue Aufgaben statt Kopien');
    pruef(sql(`select max_punkte from probeschularbeit where id = ${PID}`) === '12', '12 Prepped-Punkte (6 + 6)');

    console.log('3 Durchführung: Uhr, Teil-Reiter, Antworten');
    await s.getByRole('button', { name: 'Los – Uhr starten' }).click();
    await s.locator('[data-test="pm-laeuft"]').waitFor({ timeout: 15000 });
    const u0 = await uhrSek(s);
    pruef(u0 > 88 * 60 && u0 <= 90 * 60, `Uhr läuft (${await text(s.locator('[data-test="pm-uhr"]'))})`);
    const tabs = s.getByRole('tab');
    pruef((await tabs.count()) === 2 && (await text(tabs.nth(0))).startsWith('Teil 1') && (await tabs.nth(0).getAttribute('aria-selected')) === 'true', 'Reiter Teil 1 (aktiv) und Teil 2');
    pruef((await s.locator('#pm-teil-teil2').isHidden()) && (await s.locator('#pm-teil-teil1').isVisible()), 'nur Teil 1 ist zu sehen');
    pruef((await s.locator('.bk-erklaerung').count()) === 0, 'keine Lösungen vor der Abgabe');
    await frage(s, 'A').getByRole('radio').nth(1).click();
    await frage(s, 'B').getByRole('radio').nth(1).click();
    await frage(s, 'C').getByRole('radio').nth(0).click(); // falsch
    await aussage(s, 1).getByRole('radio', { name: 'Richtig' }).click();
    await aussage(s, 2).getByRole('radio', { name: 'Falsch' }).click();
    await aussage(s, 3).getByRole('radio', { name: 'Richtig' }).click(); // falsch
    pruef(await warte(async () => (await text(s.locator('[data-test="pm-speicher"]'))).includes('gespeichert'), 8000), 'Antworten werden zwischengespeichert');
    pruef(sql(`select ergebnis->'zwischen'->'antworten' is not null from probeschularbeit where id = ${PID}`) === 't', 'Zwischenstand in der Datenbank');
    await s.evaluate(() => window.scrollTo(0, 0));
    await shot(s, 'teil1');

    console.log('4 Pause');
    const start1 = Date.parse(sql(`select to_char(gestartet_am at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') from probeschularbeit where id = ${PID}`));
    await s.locator('[data-test="pm-pause"]').click();
    const pz = s.locator('[data-test="pm-pausiert"]');
    await pz.waitFor({ timeout: 10000 });
    pruef((await text(pz)).includes('Bei der echten Matura gibt es keine Pause'), 'Hinweis: bei der echten Matura gibt es keine Pause');
    pruef((await s.locator('#pm-teil-teil1').isHidden()) && (await s.getByRole('tab').count()) === 0, 'in der Pause sind die Aufgaben weg');
    const p1 = await uhrSek(s);
    await s.waitForTimeout(2600);
    pruef((await uhrSek(s)) === p1, `Uhr steht in der Pause (${p1} s)`);
    pruef(sql(`select ergebnis->'zwischen'->>'pauseSeit' is not null from probeschularbeit where id = ${PID}`) === 't', 'Pause in der Datenbank vermerkt');
    await pz.getByRole('button', { name: 'Weiter' }).click();
    await s.locator('#pm-teil-teil1').waitFor({ state: 'visible', timeout: 10000 });
    const start2 = Date.parse(sql(`select to_char(gestartet_am at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') from probeschularbeit where id = ${PID}`));
    pruef(start2 - start1 >= 2400, `Startzeit um die Pause verschoben (+${Math.round((start2 - start1) / 100) / 10} s) – Pausenzeit zählt nicht`);
    pruef(Math.abs((await uhrSek(s)) - p1) <= 2, 'Uhr läuft nach der Pause von dort weiter');

    console.log('5 Neuladen behält Antworten');
    await s.getByRole('tab', { name: /Teil 2/ }).click();
    pruef(await warte(() => sql(`select ergebnis->'zwischen'->>'teil' from probeschularbeit where id = ${PID}`) === 'teil2', 8000), 'offener Teil gemerkt');
    await s.reload();
    await s.locator('[data-test="pm-laeuft"]').waitFor({ timeout: 15000 });
    pruef((await s.getByRole('tab', { name: /Teil 2/ }).getAttribute('aria-selected')) === 'true', 'nach dem Neuladen: wieder Teil 2');
    await s.getByRole('tab', { name: /Teil 1/ }).click();
    pruef((await frage(s, 'A').getByRole('radio').nth(1).getAttribute('aria-checked')) === 'true' && (await frage(s, 'C').getByRole('radio').nth(0).getAttribute('aria-checked')) === 'true', 'Quiz-Antworten sind noch da');
    pruef((await aussage(s, 3).getByRole('radio', { name: 'Richtig' }).getAttribute('aria-checked')) === 'true' && (await aussage(s, 2).getByRole('radio', { name: 'Falsch' }).getAttribute('aria-checked')) === 'true', 'richtig/falsch-Antworten sind noch da');
    pruef((await uhrSek(s)) < u0 && (await uhrSek(s)) > 85 * 60, 'Uhr läuft nach dem Neuladen weiter');
    await s.getByRole('tab', { name: /Teil 2/ }).click();
    const t2 = s.locator('#pm-teil-teil2');
    pruef((await text(t2)).includes('P165 Angabe: Ein Würfelspiel'), 'Teil 2 mit Angabe (text-Baustein)');
    await t2.locator('input.bk-zahl').fill('42');
    await t2.locator('textarea').fill('Weil die Ableitung immer positiv ist.');
    pruef(await warte(() => sql(`select ergebnis->'zwischen'->'antworten'::text from probeschularbeit where id = ${PID}`).includes('42') && sql(`select ergebnis->'zwischen'->'antworten'::text from probeschularbeit where id = ${PID}`).includes('Ableitung'), 8000), 'Teil 2 gespeichert');
    await s.reload();
    await s.locator('#pm-teil-teil2').waitFor({ state: 'visible', timeout: 15000 });
    pruef((await s.locator('#pm-teil-teil2 input.bk-zahl').inputValue()) === '42' && (await s.locator('#pm-teil-teil2 textarea').inputValue()).includes('Ableitung'), 'Teil 2 nach dem Neuladen noch ausgefüllt');

    console.log('6 Abgabe und Note');
    await s.locator('[data-test="pm-laeuft"]').getByRole('button', { name: 'Abgeben' }).click();
    await s.locator('[data-test="pm-ergebnis"]').waitFor({ timeout: 40000 });
    pruef((await text(s.locator('[data-test="pm-note"]'))) === '3', `Note 3 (${await text(s.locator('[data-test="pm-note"]'))})`);
    pruef((await text(s.locator('[data-test="pm-punkte"]'))) === '22 von 36 Punkten', `22 von 36 Punkten (${await text(s.locator('[data-test="pm-punkte"]'))})`);
    const beg = await text(s.locator('[data-test="pm-begruendung"]'));
    pruef(beg.includes('Teil 1: 4 von 6 Prepped-Punkten → 16 von 24 Matura-Punkten'), 'Begründung Teil 1: 4 von 6 → 16 von 24');
    pruef(beg.includes('Teil 2: 3 von 6 Prepped-Punkten → 6 von 12 Matura-Punkten'), 'Begründung Teil 2: 3 von 6 → 6 von 12');
    pruef(beg.includes('Zusammen 22 von 36 → 3 (Befriedigend, ab 22 Punkten)'), 'Zusammen 22 von 36 → Befriedigend (ab 22)');
    pruef(beg.includes('Genau an der Grenze') && beg.includes('Vierer') && beg.includes('Noch 5 Punkte bis zum Zweier'), 'Grenzfall: genau an der Grenze, 5 Punkte bis zum Zweier');
    pruef((await text(s.locator('[data-test="pm-teil-ergebnis"][data-teil="teil1"]'))).includes('16/24') && (await text(s.locator('[data-test="pm-teil-ergebnis"][data-teil="teil2"]'))).includes('6/12'), 'Balken je Teil: 16/24 und 6/12');
    const ber = await text(s.locator('[data-test="pm-bereiche"]'));
    pruef(ber.includes('AN 1.3') && ber.includes('FA 2.1') && ber.includes('AN 3.3') && !ber.includes('WS 2.2'), `Grundkompetenzen, die danebengingen (${ber.slice(0, 120)})`);
    pruef((await text(s.locator('[data-test="pm-offen"]'))).includes('P165 Du hast die Idee'), 'offene Antwort von der KI bewertet');
    pruef(sql(`select status || ':' || note || ':' || punkte || '/' || max_punkte from probeschularbeit where id = ${PID}`) === 'abgegeben:3:7/12', 'Datenbank: abgegeben, Note 3, 7/12 Prepped-Punkte');
    pruef(sql(`select ergebnis->'matura'->>'gesamt' from probeschularbeit where id = ${PID}`) === '22', 'Datenbank: 22 Matura-Punkte im Ergebnis');
    const bw = mock().bewertung || '';
    pruef(bw.includes('P165 Begründe') && bw.includes('Weil die Ableitung'), 'KI bewertet die offene Antwort (eigener Prompt)');
    const fh = sql(`select count(*) from fehlerheft where user_id = '${A}' and quelle = 'set:${SET}' and not erledigt`);
    pruef(Number(fh) >= 3, `Fehlerheft: ${fh} Einträge (Frage C, Aussage 3, offene Antwort)`);
    pruef(sql(`select count(*) from fehlerheft where user_id = '${A}' and quelle = 'set:${SET}' and frage like '%Frage A%' and not erledigt`) === '0', 'Richtiges kommt nicht ins Fehlerheft');
    await shot(s, 'ergebnis', true);
    await s.goto(B + '/uebungen/probe-matura');
    const liste = await text(s.locator('[data-test="pm-liste"]'));
    pruef(liste.includes('Note 3 · 22/36 P.') && liste.includes('Mathematik (AHS)'), `Liste früherer Probe-Maturen mit Note (${liste.slice(0, 80)})`);

    console.log('7 Nochmal mit neuen Aufgaben, Handy, dunkel');
    await s.goto(`${B}/uebungen/probe-matura/${PID}`);
    await s.locator('[data-test="pm-nochmal"]').click();
    await s.waitForURL((u) => /\/uebungen\/probe-matura\/\d+$/.test(u.pathname) && !u.pathname.endsWith('/' + PID), { timeout: 20000 });
    const PID2 = s.url().split('/').pop();
    pruef(sql(`select (select fokus from uebungsset where id = p.set_id) || ':' || p.minuten from probeschularbeit p where id = ${PID2}`).includes('"umfang":"kurz"'), 'neue Probe-Matura mit denselben Einstellungen');
    pruef(await warte(async () => (await s.locator('[data-test="pm-bereit"]').count()) === 1, 90000), 'neue Aufgaben gebaut');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
    seiten.push(h);
    await h.goto(`${B}/uebungen/probe-matura/${PID2}`);
    await h.getByRole('button', { name: 'Los – Uhr starten' }).click();
    await h.locator('[data-test="pm-laeuft"]').waitFor({ timeout: 15000 });
    await frage(h, 'A').getByRole('radio').nth(1).click();
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: kein waagrechtes Scrollen (Probe läuft)');
    const rb = await h.getByRole('tab').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.right, r.height]));
    pruef(rb.length === 2 && rb.every(([l, r, hh]) => l >= 0 && r <= 391 && hh >= 40), 'Handy: Reiter passen nebeneinander und sind groß genug');
    await h.evaluate(() => window.scrollTo(0, 0));
    await shot(h, 'handy');
    await h.goto(B + '/uebungen/probe-matura');
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: Startseite ohne waagrechtes Scrollen');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(`${B}/uebungen/probe-matura/${PID}`);
    await d.locator('[data-test="pm-ergebnis"]').waitFor({ timeout: 15000 });
    const farben = await d.locator('[data-test="pm-bereiche"]').evaluate((e) => [getComputedStyle(e).color, getComputedStyle(document.body).backgroundColor]);
    pruef(farben[0] !== farben[1] && (await d.evaluate(() => document.documentElement.scrollWidth)) <= 1361, `dunkel: Textfarbe ${farben[0]} auf ${farben[1]}`);
    await shot(d, 'dunkel', true);

    console.log('8 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + '/uebungen/probe-matura');
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1 && (await s.locator('[data-test="pm-start"]').count()) === 0, 'aus: Seite abgeschaltet');
    await s.goto(`${B}/uebungen/probe-matura/${PID}`);
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1, 'aus: auch das Ergebnis ist weg');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test="einstieg-probe-matura"]').count()) === 0, 'aus: kein Einstieg auf /uebungen');
    await s.goto(B + '/uebungen/matura');
    pruef((await s.locator('[data-test="matura-probe-matura"]').count()) === 0, 'aus: kein Link im Matura-Training');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    aufraeumen();
    sql(`update "user" set mind14 = ${MIND14_VORHER} where id = '${A}'`);
    if (!EINWILLIGUNG_DA) sql(`delete from ki_einwilligung where user_id = '${A}'`);
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

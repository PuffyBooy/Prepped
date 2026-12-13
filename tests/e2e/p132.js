// Aktives Feedback (In-App-Mikro-Umfragen): lib/umfragen.ts, lib/umfragen-stellen.ts, app/api/umfrage,
// components/umfrage/*, app/admin/umfragen, app/konto/UmfragenAus.tsx. Schalter „umfragen“ (in den Grunddaten: nur Tester).
// - schueler.c (kein Tester): API sagt „nicht an“ (keine Karte, keine Tutor-Daumen)
// - schueler.a als Tester: Karte „Findest du dich … zurecht?“ (Stelle tour) erscheint, 🙁 → Chips + Textfeld →
//   „Schicken“ → „Danke“; gespeichert (wert 1, Grund menue, Text) und zusätzlich im Feedback-Postfach
// - Nicht nerven: gleich danach keine zweite Karte (1 pro Tag); weggeklickt → 30 Tage Ruhe an der Stelle,
//   zweimal weggeklickt → dort aus; bezug schon beantwortet → nicht mehr fragen
// - Tutor-Daumen über die API: 👍 dann 👎 auf dieselbe Antwort ersetzt (eine Zeile); falscher Wert abgelehnt
// - unter 14: kein Freitext (freitext false, Text wird nicht gespeichert)
// - Konto „Keine kurzen Fragen mehr zeigen“ → keine Karte mehr
// - Admin: /admin/umfragen zeigt die Stelle mit Antworten; Stelle „tour“ abschalten → keine Karte mehr
// Am Ende alles wieder weg (tester=false, mind14 zurück, Umfrage-Zeilen von schueler.a/c, Feedback „[Umfrage%P132%“).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const api = (p, daten) => p.evaluate(async (d) => { const r = await fetch('/api/umfrage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; }, daten);
const anfragen = (p, stelle, bezug) => p.evaluate(([s, bz]) => window.dispatchEvent(new CustomEvent('prepped:umfrage', { detail: { stelle: s, bezug: bz } })), [stelle, bezug || '']);

let mind14Vorher = null;
function aufraeumen() {
  const ids = `(select id from "user" where username in ('schueler.a', 'schueler.c'))`;
  sql(`update "user" set tester = false, umfragen_aus = false where username in ('schueler.a', 'schueler.c')`);
  if (mind14Vorher !== null) sql(`update "user" set mind14 = ${mind14Vorher === '' ? 'null' : mind14Vorher === 't'} where username = 'schueler.a'`);
  sql(`delete from umfrage_antwort where user_id in ${ids}`);
  sql(`delete from umfrage_gezeigt where user_id in ${ids}`);
  sql(`delete from feedback where text like '[Umfrage%' and text like '%P132%'`);
  sql(`delete from einstellung where schluessel = 'umfragen_stellen_aus'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  mind14Vorher = sql(`select coalesce(mind14::text, '') from "user" where username = 'schueler.a'`).slice(0, 1);
  aufraeumen();
  const sa = uid('schueler.a');
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Kein Tester: nichts an');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    await c.goto(B + '/uebungen');
    pruef((await api(c, { aktion: 'info', stelle: 'tutor' })).an === false, 'schueler.c: Tutor-Daumen aus');
    pruef((await api(c, { aktion: 'fragen', stelle: 'tour' })).zeigen === false, 'schueler.c: keine Karte');
    pruef((await api(c, { aktion: 'antworten', stelle: 'tour', wert: 3 })).ok === false, 'schueler.c: Antwort abgelehnt');

    console.log('2 Tester: Karte, Antwort, Nachfrage, Feedback-Postfach');
    sql(`update "user" set tester = true, mind14 = true where username = 'schueler.a'`);
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    await a.goto(B + '/uebungen');
    const info = await api(a, { aktion: 'info', stelle: 'tutor' });
    pruef(info.an === true && info.freitext === true, 'Tutor-Daumen an, Freitext erlaubt');
    await anfragen(a, 'tour');
    const karte = a.locator('.umfrage-karte[data-stelle="tour"]');
    await karte.waitFor({ timeout: 10000 });
    pruef((await karte.innerText()).includes('Findest du dich in Prepped gut zurecht?'), 'Karte mit Frage');
    pruef((await karte.getAttribute('aria-modal')) === null, 'Karte blockiert die Seite nicht (kein aria-modal)');
    pruef(sql(`select count(*) from umfrage_gezeigt where user_id = '${sa}' and stelle = 'tour'`) === '1', '„gezeigt“ gemerkt');
    await karte.locator('.umfrage-gesicht[aria-label="nicht gut"]').click();
    await karte.locator('.umfrage-chip', { hasText: 'Menü unklar' }).click();
    pruef((await karte.locator('.umfrage-chip.an').count()) === 1, 'Chip ausgewählt');
    await karte.locator('textarea').fill('P132 Ich finde die Übungen nicht.');
    await karte.locator('button', { hasText: 'Schicken' }).click();
    pruef(await warte(async () => (await karte.innerText().catch(() => '')).includes('Danke')), '„Danke“');
    pruef(await warte(async () => sql(`select wert || '|' || gruende || '|' || text from umfrage_antwort where user_id = '${sa}' and stelle = 'tour'`) === '1|menue|P132 Ich finde die Übungen nicht.'), 'Antwort gespeichert (wert 1, Grund, Text)');
    pruef(sql(`select rolle || '|' || seite from umfrage_antwort where user_id = '${sa}' and stelle = 'tour'`) === 'mitglied|/uebungen', 'Rolle und Seite dabei');
    const fb = sql(`select text from feedback where user_id = '${sa}' and text like '[Umfrage%P132%'`);
    pruef(fb.startsWith('[Umfrage: Nach der Einführungs-Tour] 🙁 · Menü unklar') && fb.includes('P132'), 'auch im Feedback-Postfach');
    pruef(await warte(async () => (await karte.count()) === 0, 6000), 'Karte geht nach „Danke“ von selbst zu');

    console.log('3 Nicht nerven');
    pruef((await api(a, { aktion: 'fragen', stelle: 'probe' })).zeigen === false, 'gleich danach keine zweite Karte (1 pro Tag)');
    sql(`update umfrage_gezeigt set zuletzt_am = now() - interval '2 days' where user_id = '${sa}'`);
    pruef((await api(a, { aktion: 'fragen', stelle: 'probe', bezug: 'P132-1' })).zeigen === true, 'nach 2 Tagen wieder eine Frage');
    pruef((await api(a, { aktion: 'weg', stelle: 'probe' })).ok === true, 'weggeklickt');
    sql(`update umfrage_gezeigt set zuletzt_am = now() - interval '20 days' where user_id = '${sa}'`);
    pruef((await api(a, { aktion: 'fragen', stelle: 'probe', bezug: 'P132-2' })).zeigen === false, 'weggeklickt: 30 Tage Ruhe an der Stelle');
    sql(`update umfrage_gezeigt set weg_am = now() - interval '40 days', zuletzt_am = now() - interval '40 days' where user_id = '${sa}'`);
    pruef((await api(a, { aktion: 'fragen', stelle: 'probe', bezug: 'P132-2' })).zeigen === true, 'nach 30 Tagen wieder');
    await api(a, { aktion: 'weg', stelle: 'probe' });
    sql(`update umfrage_gezeigt set weg_am = now() - interval '400 days', zuletzt_am = now() - interval '400 days' where user_id = '${sa}'`);
    pruef((await api(a, { aktion: 'fragen', stelle: 'probe', bezug: 'P132-3' })).zeigen === false, 'zweimal weggeklickt: an dieser Stelle aus');
    pruef((await api(a, { aktion: 'antworten', stelle: 'abgabe', wert: 3, bezug: 'P132-B' })).ok === true, 'Antwort zur Abgabe');
    sql(`delete from umfrage_gezeigt where user_id = '${sa}' and stelle <> 'probe'`);
    pruef((await api(a, { aktion: 'fragen', stelle: 'abgabe', bezug: 'P132-B' })).zeigen === false, 'schon beantwortet (gleicher Bezug): nicht nochmal');

    console.log('4 Tutor-Daumen');
    pruef((await api(a, { aktion: 'antworten', stelle: 'tutor', wert: 3, bezug: 'P132:1' })).ok === true, '👍');
    pruef((await api(a, { aktion: 'antworten', stelle: 'tutor', wert: 1, bezug: 'P132:1', gruende: ['zu_lang', 'gibtsnicht'] })).ok === true, 'umentschieden: 👎 mit Grund');
    pruef(sql(`select count(*) || '|' || max(wert) || '|' || max(gruende) from umfrage_antwort where user_id = '${sa}' and stelle = 'tutor'`) === '1|1|zu_lang', 'eine Zeile, ersetzt, unbekannter Grund weg');
    pruef((await api(a, { aktion: 'antworten', stelle: 'tutor', wert: 2, bezug: 'P132:2' })).ok === false, 'Wert 2 beim Daumen abgelehnt');
    pruef((await api(a, { aktion: 'fragen', stelle: 'tutor' })).zeigen === false, 'Tutor bekommt nie eine Karte');

    console.log('5 Unter 14: kein Freitext');
    sql(`update "user" set mind14 = false where username = 'schueler.a'`);
    pruef((await api(a, { aktion: 'info', stelle: 'tutor' })).freitext === false, 'freitext false');
    await api(a, { aktion: 'antworten', stelle: 'tutor', wert: 1, bezug: 'P132:3', text: 'P132 geheim' });
    pruef(sql(`select text from umfrage_antwort where user_id = '${sa}' and bezug = 'P132:3'`) === '', 'Text nicht gespeichert');
    pruef(sql(`select count(*) from feedback where text like '%P132 geheim%'`) === '0', 'nicht im Feedback-Postfach');
    sql(`update "user" set mind14 = true where username = 'schueler.a'`);

    console.log('6 Konto: keine Fragen mehr');
    sql(`delete from umfrage_gezeigt where user_id = '${sa}'`);
    await a.goto(B + '/konto/benachrichtigungen#kurze-fragen');
    const haken = a.locator('#umfragen-aus-haken');
    await haken.waitFor({ timeout: 10000 });
    pruef(!(await haken.isChecked()), 'Konto: Schalter sichtbar, aus');
    await haken.check();
    pruef(await warte(async () => sql(`select umfragen_aus from "user" where id = '${sa}'`) === 't'), 'gespeichert');
    pruef((await api(a, { aktion: 'fragen', stelle: 'probe', bezug: 'P132-9' })).zeigen === false && (await api(a, { aktion: 'fragen', stelle: 'lernkarten', bezug: 'P132-9' })).zeigen === false, 'keine Karte mehr');
    await a.reload();
    await a.locator('#umfragen-aus-haken').uncheck();
    pruef(await warte(async () => sql(`select umfragen_aus from "user" where id = '${sa}'`) === 'f'), 'wieder an');
    const pc = await login(b, 'schueler.c', 'schueler.cpass1');
    await pc.goto(B + '/konto/benachrichtigungen');
    pruef((await pc.locator('#umfragen-aus-haken').count()) === 0, 'Kein Tester: kein Konto-Schalter');

    console.log('7 Admin: Auswertung und Stelle abschalten');
    const admin = await login(b, 'admin', 'testtest1234');
    await admin.goto(B + '/admin/umfragen');
    const seite = await admin.locator('main').innerText();
    pruef(seite.includes('Nach der Einführungs-Tour') && seite.includes('Tutor-Antwort'), 'Auswertung zeigt die Stellen');
    pruef(seite.includes('P132 Ich finde die Übungen nicht.'), 'Antwort mit Text sichtbar');
    pruef(!seite.includes('P132 geheim'), 'kein Text von unter 14');
    const tourSchalter = admin.locator('.schalter-zeile[data-stelle="tour"] input');
    await tourSchalter.uncheck();
    pruef(await warte(async () => sql(`select wert from einstellung where schluessel = 'umfragen_stellen_aus'`).split(',').includes('tour')), 'Stelle „tour“ abgeschaltet');
    pruef((await api(a, { aktion: 'fragen', stelle: 'tour' })).zeigen === false, 'abgeschaltete Stelle: keine Karte');
    pruef((await api(a, { aktion: 'fragen', stelle: 'probe', bezug: 'P132-10' })).zeigen === true, 'andere Stelle geht noch');
    await admin.reload();
    await admin.locator('.schalter-zeile[data-stelle="tour"] input').check();
    pruef(await warte(async () => !sql(`select coalesce((select wert from einstellung where schluessel = 'umfragen_stellen_aus'), '')`).split(',').includes('tour')), 'wieder an');
    const sc = await login(b, 'schueler.c', 'schueler.cpass1');
    const r = await sc.goto(B + '/admin/umfragen');
    pruef(!r || r.status() !== 200 || !(await sc.locator('main').innerText()).includes('Stellen an/aus'), 'Schüler kommt nicht auf die Admin-Seite');

    fehler.push(...a.__fehler, ...c.__fehler, ...admin.__fehler, ...pc.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from umfrage_antwort where user_id = '${sa}'`) === '0' && sql(`select count(*) from "user" where tester and username in ('schueler.a', 'schueler.c')`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

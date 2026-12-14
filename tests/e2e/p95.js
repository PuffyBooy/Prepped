// Etappe 5 · Challenges (Schalter „challenges“, lib/challenges.ts, app/gruppen/challenge-aktionen.ts,
// components/challenge/*, Gruppenseite app/gruppen/[id], Probetest-Seite app/[fach]/[thema]/[bereich] mit ?challenge=ID):
// 1 Schalter „nur Tester“: schueler.c (kein Tester) sieht den Abschnitt nicht, schueler.a (Tester) sieht ihn
// 2 „Challenge starten“: nur Probetests der Gruppe (nicht der einer anderen Gruppe), Titel vorgeschlagen, Enddatum in 7 Tagen;
//   Enddatum über 60 Tage → Fehler; höchstens 3 laufende
// 3 Mitmachen: Probetest mit Challenge-Leiste; Quiz 1 von 2 richtig + Aufgabe selbst „richtig“ → 2 von 3 (67 %);
//   zweiter Versuch ohne Antworten → 0 %, bestes bleibt 67 %, Versuche 2
// 4 schueler.c (jetzt Tester) macht 3 von 3 → Rangliste: c Platz 1, a Platz 2, eigene Zeile markiert
// 5 Server prüft: andere Seite mit ?challenge → keine Leiste; Admin (kein Mitglied) → keine Leiste;
//   Schalter für die Person aus → Abgabe verweigert; Challenge vorbei → Abgabe verweigert, Leiste „vorbei“, Rangliste unter „Beendete“
// 6 Löschen: nicht für normale Mitglieder, die sie nicht gestartet haben; Gruppen-Admin löscht
// Testdaten erfunden (alles mit „p95-“). Am Ende: Gruppen, Themen, Seiten, Fehlerheft-Einträge, Tester-Flags weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 });
  return p;
}
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };

const A = sql(`select id from "user" where username='schueler.a'`);
const C = sql(`select id from "user" where username='schueler.c'`);
const THEMA = 'mathematik/p95-thema';
const ANDERES = 'mathematik/p95-anderes';
const HEUTE = sql(`select (now() at time zone 'Europe/Vienna')::date`);
const PLUS = (n) => sql(`select ((now() at time zone 'Europe/Vienna')::date + ${n})::text`);
// Probetest: Quiz mit 2 Fragen (am Server nachgeprüft) und 1 Aufgabe zum Selbst-Einschätzen → 3 Punkte
const BLOECKE = JSON.stringify([
  { id: 'p95q', typ: 'quiz', titel: 'P95 Quiz', fragen: [
    { frage: 'P95 Wie viel ist 2+2?', antworten: ['drei', 'vier'], richtig: 1, erklaerung: '' },
    { frage: 'P95 Wie viel ist 3+3?', antworten: ['sechs', 'sieben'], richtig: 0, erklaerung: '' },
  ] },
  { id: 'p95a', typ: 'aufgaben', titel: 'P95 Aufgaben', aufgaben: [{ frage: 'P95 Rechne 5 mal 5', loesung: '25' }] },
]).replace(/'/g, "''");

function aufraeumen() {
  sql(`delete from fehlerheft where user_id in ('${A}', '${C}') and (thema_id like 'mathematik/p95-%' or quelle in (select 'seite:' || id from stoff_seite where thema_id like 'mathematik/p95-%'));
    delete from seitenaufruf where thema_id like 'mathematik/p95-%';
    delete from klasse where name like 'p95-%';
    delete from stoff_seite where thema_id like 'mathematik/p95-%';
    delete from thema_info where thema_id like 'mathematik/p95-%';
    delete from stoff_thema where slug like 'p95-%';
    delete from rate_limit`);
}

/** Probetest bearbeiten: Quiz-Antworten (Text der Antwort je Frage), Aufgabe selbst einschätzen (true/false/null), abgeben */
async function bearbeiten(p, quiz, aufgabe) {
  const q = p.locator('.bk-quiz');
  for (let i = 0; i < quiz.length; i++) if (quiz[i]) await q.locator('ol > li').nth(i).getByRole('radio', { name: quiz[i] }).click();
  if (quiz.some(Boolean)) await q.getByRole('button', { name: 'Auswerten' }).click();
  if (aufgabe !== null) {
    await p.locator('.bk-aufgaben summary', { hasText: 'Lösung anzeigen' }).first().click();
    await p.locator('.bk-aufgaben').getByRole('button', { name: aufgabe ? '✓ Richtig' : '✗ Noch nicht' }).click();
  }
  await p.waitForTimeout(600);
  await p.locator('[data-test=challenge-abgeben]').click();
}

(async () => {
  aufraeumen();
  // Schalter auf „nur Tester“ (wie in den Grunddaten; ohne Zeile gilt die Vorgabe „fertig“). Stand er anders, 30 s warten.
  const vorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'challenges'), '')`);
  sql(`insert into funktion_schalter (schluessel, stufe) values ('challenges', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  if (vorher !== 'tester') await new Promise((r) => setTimeout(r, 31000));
  sql(`update "user" set tester = (username = 'schueler.a') where username in ('schueler.a', 'schueler.c')`);
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p95-Lerngruppe', '2026/27', 'P95T-ESTG', 'gruppe', '${A}') returning id`).split('\n')[0]);
  const G2 = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p95-Andere', '2026/27', 'P95T-ANDR', 'gruppe', '${A}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${A}', 'gruppen_admin'), (${G}, '${C}', 'schueler'), (${G2}, '${A}', 'gruppen_admin')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, sichtbar) values ('mathematik', 'p95-thema', 'P95 Thema', '2026-12-01', true), ('mathematik', 'p95-anderes', 'P95 Anderes', '2026-12-01', true)`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${A}', ${G}, true), ('${ANDERES}', '${A}', ${G2}, true)`);
  const SID = Number(sql(`insert into stoff_seite (thema_id, slug, titel, reihenfolge, sichtbar, bloecke) values ('${THEMA}', 'probetest', 'Probetest', 40, true, '${BLOECKE}') returning id`).split('\n')[0]);
  sql(`insert into stoff_seite (thema_id, slug, titel, reihenfolge, sichtbar, bloecke) values ('${ANDERES}', 'probetest', 'Probetest', 40, true, '${BLOECKE}')`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);

    console.log('1 Schalter „nur Tester“');
    pruef(await warte(async () => { await a.goto(B + `/gruppen/${G}`); return (await a.locator('[data-test=challenges]').count()) === 1; }, 40000), 'schueler.a (Tester): Abschnitt „Challenges“');
    pruef((await a.locator('#challenges [data-beta]').count()) >= 1, 'mit Beta-Abzeichen');
    await c.goto(B + `/gruppen/${G}`);
    pruef((await c.locator('[data-test=challenges]').count()) === 0, 'schueler.c (kein Tester): kein Abschnitt');

    console.log('2 Challenge starten');
    await a.locator('#challenge-starten summary').click();
    const optionen = await a.locator('#ch-seite option').allInnerTexts();
    pruef(optionen.length === 1 && optionen[0].includes('P95 Thema'), `nur der Probetest der Gruppe zur Wahl (${optionen.join(' / ')})`);
    pruef((await a.locator('#ch-titel').inputValue()) === 'Challenge: P95 Thema', 'Titel vorgeschlagen');
    pruef((await a.locator('#ch-bis').inputValue()) === PLUS(7), `Enddatum vorbelegt: in 7 Tagen (${PLUS(7)})`);
    // zu weit: am Browser vorbei (max-Attribut entfernen) – der Server lehnt ab
    await a.locator('#ch-bis').evaluate((el, w) => { el.removeAttribute('max'); el.value = w; }, PLUS(61));
    await a.locator('#challenge-starten button[type=submit]').click();
    await a.locator('#challenge-starten .meldung').waitFor({ timeout: 10000 });
    pruef((await text(a, '#challenge-starten .meldung')).includes('höchstens 60 Tage'), 'über 60 Tage → abgelehnt');
    await a.locator('#ch-bis').fill(PLUS(7));
    await a.locator('#ch-titel').fill('P95 Mathe-Challenge');
    await a.locator('#challenge-starten button[type=submit]').click();
    pruef(await warte(() => sql(`select count(*) from challenge where klasse_id = ${G}`) === '1', 15000), 'Challenge gespeichert');
    const [CH, chSeite, chBis, chTitel] = sql(`select id, seite_id, bis, titel from challenge where klasse_id = ${G}`).split('|');
    pruef(Number(chSeite) === SID && chBis === PLUS(7) && chTitel === 'P95 Mathe-Challenge', `Seite, Enddatum, Titel (${chSeite}, ${chBis}, ${chTitel})`);
    await a.goto(B + `/gruppen/${G}`);
    const zeile = a.locator(`#challenges li[data-challenge="${CH}"]`);
    pruef((await zeile.innerText()).includes('noch 7 Tage'), 'Countdown „noch 7 Tage“');
    // höchstens 3 laufende
    sql(`insert into challenge (klasse_id, thema_id, seite_id, titel, bis, erstellt_von) values (${G}, '${THEMA}', ${SID}, 'p95 zwei', '${HEUTE}', '${A}'), (${G}, '${THEMA}', ${SID}, 'p95 drei', '${HEUTE}', '${A}')`);
    await a.reload();
    pruef((await text(a, '#challenges')).includes('Es laufen schon 3 Challenges') && (await a.locator('#challenge-starten').count()) === 0, '3 laufen → kein „Challenge starten“');
    pruef((await a.locator('#challenges li', { hasText: 'p95 zwei' }).innerText()).includes('endet heute'), 'letzter Tag: „endet heute“');
    sql(`delete from challenge where klasse_id = ${G} and titel in ('p95 zwei', 'p95 drei')`);

    console.log('3 Mitmachen (schueler.a)');
    await a.reload();
    await a.locator(`#challenges li[data-challenge="${CH}"] [data-test=mitmachen]`).click();
    await a.waitForURL((u) => u.pathname === `/${THEMA}/probetest` && u.searchParams.get('challenge') === CH, { timeout: 15000 });
    pruef((await text(a, '[data-test=challenge-leiste]')).includes('P95 Mathe-Challenge'), 'Probetest mit Challenge-Leiste');
    await bearbeiten(a, ['vier', 'sieben'], true);
    await a.locator('[data-test=challenge-ergebnis]').waitFor({ timeout: 15000 });
    pruef((await text(a, '[data-test=challenge-ergebnis]')).includes('2 von 3 Punkten (67 %)'), 'Ergebnis: 2 von 3 (67 %) – ' + (await text(a, '[data-test=challenge-ergebnis]')));
    pruef(sql(`select punkte || '/' || max_punkte || '/' || versuche from challenge_ergebnis where challenge_id = ${CH} and user_id = '${A}'`) === '2/3/1', 'gespeichert: 2/3, 1 Versuch');
    await a.getByRole('button', { name: 'Neuer Versuch' }).click();
    await bearbeiten(a, [], null);
    await a.locator('[data-test=challenge-ergebnis]').waitFor({ timeout: 15000 });
    pruef((await text(a, '[data-test=challenge-abgabe]')).includes('bleibt 67 %'), 'zweiter Versuch 0 % – bestes bleibt 67 %');
    pruef(sql(`select punkte || '/' || max_punkte || '/' || versuche from challenge_ergebnis where challenge_id = ${CH} and user_id = '${A}'`) === '2/3/2', 'bestes Ergebnis bleibt, Versuche 2');

    console.log('4 schueler.c macht mit, Rangliste');
    sql(`update "user" set tester = true where username = 'schueler.c'`);
    await c.goto(B + `/gruppen/${G}`);
    pruef((await c.locator('[data-test=challenges]').count()) === 1, 'schueler.c (jetzt Tester) sieht den Abschnitt');
    pruef((await c.locator(`#challenges li[data-challenge="${CH}"] [data-test=challenge-loeschen]`).count()) === 0, 'schueler.c (nicht gestartet, kein Admin): kein „Löschen“');
    await c.locator(`#challenges li[data-challenge="${CH}"] [data-test=mitmachen]`).click();
    await c.waitForURL((u) => u.searchParams.get('challenge') === CH, { timeout: 15000 });
    await bearbeiten(c, ['vier', 'sechs'], true);
    await c.locator('[data-test=challenge-ergebnis]').waitFor({ timeout: 15000 });
    pruef((await text(c, '[data-test=challenge-ergebnis]')).includes('3 von 3 Punkten (100 %)'), 'schueler.c: 3 von 3 (100 %)');
    await c.goto(B + `/gruppen/${G}`);
    const zeilen = c.locator(`#challenges li[data-challenge="${CH}"] [data-test=rangliste] tbody tr`);
    pruef((await zeilen.count()) === 2, 'Rangliste: 2 Personen (nur wer mitgemacht hat)');
    const erste = await zeilen.nth(0).innerText();
    pruef((await zeilen.nth(0).getAttribute('data-platz')) === '1' && erste.includes('(du)') && erste.includes('100 %'), 'Platz 1: schueler.c, eigene Zeile markiert – ' + erste.replace(/\s+/g, ' '));
    const zweite = (await zeilen.nth(1).innerText()).replace(/\s+/g, ' ');
    pruef((await zeilen.nth(1).getAttribute('data-platz')) === '2' && zweite.includes('67 %') && /\b2$/.test(zweite.trim()), 'Platz 2: schueler.a, 67 %, 2 Versuche – ' + zweite);
    pruef(!(await text(c, '#challenges')).toLowerCase().includes('gewinnspiel'), 'kein „Gewinnspiel“');

    console.log('5 Prüfungen am Server');
    await a.goto(B + `/${ANDERES}/probetest?challenge=${CH}`);
    pruef((await a.locator('.lern-seite').count()) === 1 && (await a.locator('[data-test=challenge-leiste]').count()) === 0, 'andere Probetest-Seite mit ?challenge → keine Leiste');
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await admin.goto(B + `/${THEMA}/probetest?challenge=${CH}`);
    pruef((await admin.locator('[data-test=challenge-leiste]').count()) === 0, 'Admin (kein Mitglied) → keine Leiste');
    // Schalter für die Person aus, während die Seite offen ist → Abgabe verweigert
    await c.goto(B + `/${THEMA}/probetest?challenge=${CH}`);
    sql(`update "user" set tester = false where username = 'schueler.c'`);
    await bearbeiten(c, ['vier', 'sechs'], null);
    await c.locator('[data-test=challenge-abgabe] .meldung.fehler').waitFor({ timeout: 15000 });
    pruef((await text(c, '[data-test=challenge-abgabe]')).includes('gibt es hier (noch) nicht'), 'Schalter aus → Abgabe verweigert');
    pruef(sql(`select versuche from challenge_ergebnis where challenge_id = ${CH} and user_id = '${C}'`) === '1', 'nichts gezählt');
    sql(`update "user" set tester = true where username = 'schueler.c'`);
    // Challenge endet, während die Seite offen ist → Abgabe verweigert
    await c.reload();
    sql(`update challenge set bis = '${PLUS(-1)}' where id = ${CH}`);
    await bearbeiten(c, ['vier', 'sechs'], null);
    await c.locator('[data-test=challenge-abgabe] .meldung.fehler').waitFor({ timeout: 15000 });
    pruef((await text(c, '[data-test=challenge-abgabe]')).includes('schon vorbei'), 'vorbei → Abgabe verweigert');
    await c.reload();
    pruef((await text(c, '[data-test=challenge-leiste]')).includes('vorbei') && (await c.locator('[data-test=challenge-abgeben]').count()) === 0, 'Leiste „vorbei“, kein „Ergebnis abgeben“');
    await c.goto(B + `/gruppen/${G}`);
    pruef((await c.locator(`#challenges li[data-challenge="${CH}"]`).count()) === 0, 'nicht mehr unter den laufenden');
    await c.locator('#challenges-beendet summary').click();
    pruef((await c.locator(`#challenges-beendet [data-challenge="${CH}"] [data-test=rangliste] tbody tr`).count()) === 2, 'unter „Beendete Challenges“ mit Rangliste');

    console.log('6 Löschen (Gruppen-Admin)');
    await a.goto(B + `/gruppen/${G}`);
    await a.locator('#challenges-beendet summary').click();
    await a.locator(`#challenges-beendet [data-challenge="${CH}"] [data-test=challenge-loeschen]`).click();
    pruef(await warte(() => sql(`select count(*) from challenge where id = ${CH}`) === '0', 15000), 'Challenge gelöscht (Ergebnisse mit)');
    pruef(sql(`select count(*) from challenge_ergebnis where challenge_id = ${CH}`) === '0', 'Ergebnisse weg');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    aufraeumen();
    sql(`update "user" set tester = false where username in ('schueler.a', 'schueler.c')`);
    sql(`insert into funktion_schalter (schluessel, stufe) values ('challenges', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

// Etappe 14 · Probeschularbeit, Notenrechner, Dranbleiben (Schalter „probeschularbeit“, „notenrechner“, „tagesziel“,
// alle in den Grunddaten auf „tester“; lib/probeschularbeit.ts, lib/notenrechner-rechnen.ts, lib/dranbleiben.ts, app/uebungen/…):
// Zwei eigene Personen in den Klassen von schueler.a: p109.a (Tester, mind. 14, KI-Einwilligung), p109.b (kein Tester).
// Eine Prüfung „P109 Schularbeit“ (Mathematik, in 5 Tagen, Notenschlüssel der Lehrkraft 90/75/60/45), eine Lernseite mit Quiz.
// 1 Tagesziel auf „5 Aufgaben“ stellen, Quiz auf der Lernseite → 2 Aufgaben gezählt
// 2 Probeschularbeit aus der Prüfung (Mock-KI: 5 Aufgaben, 12 Punkte), Schlüssel der Lehrkraft vorausgefüllt, Uhr, Antworten,
//   Abgabe → 9 von 12 Punkten (offene Antwort 6 von 9 → 3 von 4), Note 2 nach 90/75/60/45; Fehlerheft mit Fach; Versuch
// 3 Tagesziel erreicht (2 + 8 Aufgaben), Serie 4 Tage mit Joker an Tag −3; Zeile auf „Heute“; Fehlerheft-Filter nach Fach
// 4 Notenrechner: „mindestens einen Dreier“ (mit Punkten), Einser, „rechnerisch sicher“, „nicht mehr erreichbar“; gespeichert;
//   Note der Probeschularbeit im Rechner
// 5 Lernplan rückwärts aus der Prüfung: Tage bis dahin, letzter zum Wiederholen, abhaken
// 6 p109.b (kein Tester): kein Einstieg, Seiten abgeschaltet, keine Knöpfe auf der Prüfung, keine Zeile auf „Heute“
// Am Ende: Personen, Prüfung und Lernseite weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = [['p109.a', true], ['p109.b', false]];
const THEMA = 'mathematik/lineare-funktionen';
const HEUTE = `(now() at time zone 'Europe/Vienna')::date`;
const tag = (n) => sql(`select to_char(${HEUTE} + ${n}, 'YYYY-MM-DD')`);
const QUIZ = [{ id: 'p109q', typ: 'quiz', titel: 'P109 Quiz', fragen: [
  { frage: 'P109 Was ist 1+1?', antworten: ['2', '3'], richtig: 0, erklaerung: '' },
  { frage: 'P109 Was ist 2+3?', antworten: ['5', '6'], richtig: 0, erklaerung: '' },
] }];
const MOCKS = ['mock-probe.json', 'mock-probe-bewertung.json'];

function aufraeumen() {
  sql(`delete from stoff_seite where slug like 'p109-%';
    delete from pruefung where titel like 'P109%';
    delete from "user" where username like 'p109.%';
    delete from rate_limit; delete from login_fehlversuch`);
  for (const f of MOCKS) try { fs.unlinkSync(__dirname + '/' + f); } catch {}
}

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P109', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into ki_einwilligung (user_id, version) values ('${id}-id', '2026-12-03')`);
    // dieselben Klassen wie schueler.a: „Lineare Funktionen“ gehört einer Lehrkraft und ist nur für deren Klassen sichtbar
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select klasse_id, '${id}-id', rolle from klassen_mitglied where user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const A = 'p109_a-id';
  const PR = sql(`insert into pruefung (fach, art, titel, datum, themen, notenschluessel) values ('mathematik', 'Schularbeit', 'P109 Schularbeit', ${HEUTE} + 5, '["lineare-funktionen"]'::jsonb, '[90,75,60,45]'::jsonb) returning id`).split('\n')[0];
  sql(`insert into stoff_seite (thema_id, slug, titel, bloecke, sichtbar) values ('${THEMA}', 'p109-quiz', 'P109 Quiz', '${JSON.stringify(QUIZ)}'::jsonb, true)`);
  // Serie: gestern, vorgestern und vor 4 Tagen geschafft (vor 3 Tagen rettet der Joker)
  for (const n of [1, 2, 4]) sql(`insert into lern_tag (user_id, tag, aufgaben, sekunden, erreicht) values ('${A}', ${HEUTE} - ${n}, 20, 900, true)`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const a = await login(b, 'p109.a', PW);
    seiten.push(a);

    console.log('1 Tagesziel einstellen, Übung zählt');
    await a.goto(B + '/uebungen');
    // Welle 1 (20.12.): nur noch die Probeschularbeit hat eine Kachel; Notenrechner und Dranbleiben erreicht man über das Menü Lernen
    pruef((await a.locator('[data-test="einstieg-probeschularbeit"]').count()) === 1, 'Einstieg „probeschularbeit“ auf /uebungen');
    for (const e of ['notenrechner', 'dranbleiben']) pruef((await a.locator(`[data-test="einstieg-${e}"]`).count()) === 0, `Keine Kachel „${e}“ mehr auf /uebungen`);
    await a.goto(B + '/uebungen/dranbleiben');
    await a.locator('select[aria-label="Tagesziel in"]').selectOption('aufgaben');
    pruef(await warte(() => sql(`select coalesce((select ziel_art || ':' || ziel_menge from dranbleiben where user_id = '${A}'), '')`) === 'aufgaben:20'), 'Tagesziel in Aufgaben (Vorgabe 20)');
    await a.waitForTimeout(800);
    await a.locator('select[aria-label="Wie viele"]').selectOption('5');
    pruef(await warte(() => sql(`select ziel_art || ':' || ziel_menge from dranbleiben where user_id = '${A}'`) === 'aufgaben:5'), 'Tagesziel: 5 Aufgaben pro Tag');
    await a.goto(`${B}/${THEMA}/p109-quiz`);
    const quiz = a.locator('.bk-quiz');
    await quiz.getByRole('radio').filter({ hasText: '2' }).first().click();
    await quiz.getByRole('radio').filter({ hasText: '5' }).first().click();
    await quiz.getByRole('button', { name: 'Auswerten' }).click();
    const heuteAufgaben = () => sql(`select coalesce((select aufgaben from lern_tag where user_id = '${A}' and tag = ${HEUTE}), 0)`);
    pruef(await warte(async () => heuteAufgaben() === '2'), `Quiz auf der Lernseite: 2 Aufgaben gezählt (${heuteAufgaben()})`);
    pruef(sql(`select erreicht from lern_tag where user_id = '${A}' and tag = ${HEUTE}`) === 'f', 'Tagesziel (5) noch nicht erreicht');

    console.log('2 Probeschularbeit');
    await a.goto(B + '/pruefungen/' + PR);
    await a.locator('[data-test="probe-knopf"]').click();
    await a.waitForURL((u) => u.pathname === '/uebungen/probeschularbeit', { timeout: 15000 });
    pruef((await a.locator('#ps-pruefung').inputValue()) === PR, 'Prüfung ist vorausgewählt');
    pruef((await a.locator('input[name="grenze-1"]').inputValue()) === '90' && (await a.locator('input[name="grenze-2"]').inputValue()) === '75', 'Notenschlüssel der Lehrkraft vorausgefüllt (90/75/…)');
    pruef((await text(a.locator('[data-test="probe-start"] details summary'))).includes('von deiner Lehrkraft'), '„von deiner Lehrkraft“');
    await a.locator('.ps-option[data-minuten="30"]').click();
    await a.getByRole('button', { name: 'Probeschularbeit erstellen' }).click();
    await a.waitForURL(/\/uebungen\/probeschularbeit\/\d+$/, { timeout: 20000 });
    const PID = a.url().split('/').pop();
    const SET = sql(`select set_id from probeschularbeit where id = ${PID}`);
    pruef(await warte(async () => (await a.locator('[data-test="probe-bereit"]').count()) === 1, 90000), 'Die KI hat die Probeschularbeit gebaut');
    const bereit = await text(a.locator('[data-test="probe-bereit"]'));
    pruef(bereit.includes('5 Aufgaben · 12 Punkte · 30 min'), `5 Aufgaben, 12 Punkte, 30 min (${bereit.slice(0, 80)})`);
    pruef(!bereit.includes('P109 nicht erlaubt'), 'Lernkarten zählen nicht als Aufgabe');
    const auftrag = JSON.parse(fs.readFileSync(__dirname + '/mock-probe.json', 'utf8')).texte;
    pruef(auftrag.includes('genau 5 Aufgaben') && auftrag.includes('P109 Schularbeit'), 'Auftrag an die KI: 5 Aufgaben, für die Prüfung');
    await a.getByRole('button', { name: 'Los – Uhr starten' }).click();
    await a.locator('[data-test="probe-laeuft"]').waitFor({ timeout: 15000 });
    pruef(/⏱ (29|30):\d\d/.test(await text(a.locator('[data-test="probe-uhr"]'))), 'Uhr läuft (30 Minuten)');
    pruef(sql(`select gestartet_am is not null from probeschularbeit where id = ${PID}`) === 't', 'Startzeit gespeichert');
    // Quiz 2/2, Richtig-falsch 1/2, Lücken 1/2, Rechnen 1/1 (2 P.), Erklären → Mock 6 von 9 → 3 von 4
    await a.locator('.bk-quiz').getByRole('radio').filter({ hasText: '4' }).first().click();
    await a.locator('.bk-quiz').getByRole('radio').filter({ hasText: '9' }).first().click();
    const rf = a.locator('.bk-richtigfalsch').getByRole('radio', { name: 'Richtig', exact: true });
    await rf.nth(0).click();
    await rf.nth(1).click();
    await a.locator('.bk-lueckentext input[aria-label="Lücke 1"]').fill('Steigung');
    const angabe = await a.locator('.bk-rechnen li').first().innerText();
    const [, x, y] = angabe.match(/Rechne (\d+) \+ (\d+)/) || [];
    await a.locator('.bk-rechnen input.bk-zahl').fill(String(Number(x) + Number(y)));
    await a.locator('.bk-erklaeren textarea').fill('Wenn x um 1 größer wird, geht f(x) um k rauf.');
    pruef((await a.locator('.bk-quiz').getByRole('button', { name: 'Auswerten' }).count()) === 0, 'keine eigenen „Auswerten“-Knöpfe');
    await a.getByRole('button', { name: 'Abgeben' }).first().click();
    pruef(await warte(async () => (await a.locator('[data-test="probe-ergebnis"]').count()) === 1, 60000), 'Ergebnis nach der Abgabe');
    pruef((await text(a.locator('[data-test="probe-note"]'))) === '2', `Note 2 (${await text(a.locator('[data-test="probe-note"]'))})`);
    const punkte = await text(a.locator('[data-test="probe-punkte"]'));
    pruef(punkte.includes('9 von 12 Punkten (75 %)'), `9 von 12 Punkten (${punkte})`);
    const balken = [];
    for (const z of await a.locator('[data-test="probe-aufgabe"]').all()) balken.push((await z.locator('b').innerText()).trim());
    pruef(balken.join(',') === '2/2,1/2,1/2,2/2,3/4', `Punkte je Aufgabe (${balken.join(',')})`);
    const offen = await text(a.locator('[data-test="probe-offen"]'));
    pruef(offen.includes('6 von 9 Punkten') && offen.includes('P109 Du hast die Idee verstanden'), 'offene Antwort: Text-Bewertung 6 von 9');
    pruef((await text(a.locator('[data-test="probe-verloren"]'))).includes('P109 d ist die Steigung.'), '„Hier hast du Punkte verloren“ nennt die falsche Aussage');
    const bewertung = JSON.parse(fs.readFileSync(__dirname + '/mock-probe-bewertung.json', 'utf8')).texte;
    pruef(bewertung.includes('geht f(x) um k rauf') && bewertung.includes('k gibt an'), 'KI bekam Antwort und Musterlösung');
    pruef(sql(`select status || '|' || punkte || '|' || note || '|' || max_punkte from probeschularbeit where id = ${PID}`) === 'abgegeben|9|2|12', 'gespeichert: abgegeben, 9 von 12, Note 2');
    pruef(sql(`select count(*) from uebungs_versuch where set_id = ${SET} and modus = 'probeschularbeit' and richtig = 9 and gesamt = 12 and note = 2`) === '1', 'Versuch gespeichert');
    const fh = sql(`select count(*) || '|' || count(*) filter (where fach = 'mathematik') from fehlerheft where user_id = '${A}' and quelle = 'set:${SET}' and not erledigt`);
    pruef(fh === '2|2', `Fehlerheft: 2 Fehler (Aussage, Lücke) mit Fach Mathematik (${fh})`);
    pruef(sql(`select count(*) from notenrechner where user_id = '${A}' and schluessel is not null`) === '0', 'Schlüssel der Lehrkraft wird nicht als eigener gespeichert');
    const rechnerLink = await a.locator('[data-test="zum-rechner"]').getAttribute('href');
    pruef(rechnerLink === '/uebungen/notenrechner?fach=mathematik&probe=2', `Sprung in den Notenrechner (${rechnerLink})`);

    console.log('3 Tagesziel und Serie');
    pruef(heuteAufgaben() === '10', `2 + 8 Aufgaben heute (${heuteAufgaben()})`);
    await a.goto(B + '/uebungen/dranbleiben');
    pruef((await a.locator('[data-test="tagesziel"] [data-test="tagesziel-ring"]').getAttribute('data-prozent')) === '100', 'Ring voll (100 %)');
    pruef((await text(a.locator('[data-test="tagesziel-text"]'))).startsWith('Tagesziel geschafft'), 'Tagesziel geschafft');
    pruef((await text(a.locator('[data-test="serie-tage"]'))) === '4', `Serie: 4 Tage (${await text(a.locator('[data-test="serie-tage"]'))})`);
    const stand = async (n) => a.locator(`[data-test="serie"] [data-tag="${tag(n)}"]`).getAttribute('data-stand');
    pruef((await stand(-3)) === 'joker' && (await stand(-4)) === 'an' && (await stand(0)) === 'an', 'vor 3 Tagen: Joker, sonst geschafft');
    await a.goto(B + '/');
    pruef((await text(a.locator('[data-test="heute-tagesziel"]'))).includes('Serie 4 Tage'), '„Heute“: Tagesziel mit Serie');
    // Filter nach Fach gibt es ab zwei Fächern: ein Fehler in Englisch dazu
    sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, titel, frage, deine, loesung, block) values ('${A}', 'p109-en', 'p109-en', 'englisch', 'P109 Englisch', 'P109 go → ?', 'goed', 'went', '{"id":"p109-en","typ":"quiz","titel":"","fragen":[{"frage":"P109 go → ?","antworten":["went","goed"],"richtig":0,"erklaerung":""}]}'::jsonb)`);
    await a.goto(B + '/uebungen/fehlerheft');
    pruef((await a.locator('.chip-link[data-fach="mathematik"]').count()) === 1 && (await a.locator('.chip-link[data-fach="englisch"]').count()) === 1, 'Fehlerheft: Filter nach Fach');
    await a.locator('.chip-link[data-fach="mathematik"]').click();
    await a.waitForURL((u) => u.searchParams.get('fach') === 'mathematik', { timeout: 15000 });
    const fhText = await a.locator('main').innerText();
    pruef(!fhText.includes('P109 go') && fhText.includes('P109 d ist die Steigung'), 'nur Mathematik-Fehler');

    console.log('4 Notenrechner');
    await a.goto(B + '/uebungen/notenrechner?fach=mathematik');
    const satz = () => text(a.locator('[data-test="nr-satz"]'));
    const zusatz = () => text(a.locator('[data-test="nr-zusatz"]'));
    const dazu = async (art, note) => {
      await a.locator('#nr-art').selectOption(art);
      await a.locator('#nr-note').selectOption(String(note));
      await a.getByRole('button', { name: '+ Note dazu' }).click();
    };
    await dazu('sa', 2);
    await dazu('test', 1);
    await a.getByRole('button', { name: 'Ziel: Zweier' }).click();
    pruef((await satz()) === 'Für den Zweier brauchst du bei der nächsten Schularbeit mindestens einen Dreier.', `Zweier: ${await satz()}`);
    pruef((await zusatz()).includes('mindestens 63 % der Punkte (bei 48 Punkten ab 31)'), `Punkte nach dem Schlüssel (${await zusatz()})`);
    await a.getByRole('button', { name: 'Ziel: Einser' }).click();
    pruef((await satz()).includes('Für den Einser brauchst du bei der nächsten Schularbeit mindestens einen Einser.'), `Einser: ${await satz()}`);
    await a.getByRole('button', { name: 'Ziel: Vierer' }).click();
    pruef((await satz()).startsWith('Den Vierer hast du rechnerisch sicher'), `Vierer: ${await satz()}`);
    while (await a.locator('[data-test="nr-eintrag"]').count()) await a.locator('[data-test="nr-eintrag"] button').first().click();
    await dazu('sa', 5);
    await dazu('sa', 4);
    await dazu('test', 4);
    await a.getByRole('button', { name: 'Ziel: Zweier' }).click();
    pruef((await satz()) === 'Der Zweier ist mit der nächsten Schularbeit allein nicht mehr erreichbar: Selbst mit einem Einser käme dein Schnitt auf 3,4.', `nicht mehr erreichbar: ${await satz()}`);
    pruef(await warte(async () => (await a.locator('[data-test="notenrechner"]').getAttribute('data-speichern')) === 'gespeichert'), 'gespeichert');
    pruef(sql(`select jsonb_array_length(eintraege) || '|' || ziel from notenrechner where user_id = '${A}' and fach = 'mathematik'`) === '3|2', 'in der Datenbank: 3 Noten, Ziel 2');
    await a.goto(B + '/uebungen/notenrechner?fach=mathematik&probe=2');
    pruef((await a.locator('[data-test="nr-eintrag"]').count()) === 3 && (await satz()).includes('nicht mehr erreichbar'), 'nach dem Neuladen wie vorher');
    pruef((await text(a.locator('[data-test="nr-probe"]'))).includes('Deine Probeschularbeit war ein Zweier'), 'Note der Probeschularbeit im Rechner');

    console.log('5 Lernplan rückwärts');
    await a.goto(B + '/pruefungen/' + PR);
    await a.locator('[data-test="lernplan-knopf"]').click();
    await a.waitForURL((u) => u.pathname === '/uebungen/dranbleiben', { timeout: 15000 });
    const plan = a.locator(`[data-test="lernplan-rueckwaerts"][data-pruefung="${PR}"]`);
    await plan.waitFor({ timeout: 15000 });
    const tage = plan.locator('li.lp-tag');
    pruef((await tage.count()) === 5, `5 Lerntage bis zur Prüfung (${await tage.count()})`);
    pruef((await tage.first().getAttribute('data-datum')) === tag(0) && (await tage.last().getAttribute('data-datum')) === tag(4), 'von heute bis zum Tag davor');
    pruef((await tage.last().innerText()).includes('Wiederholen'), 'letzter Tag: Wiederholen');
    pruef((await tage.first().innerText()).length > 10, 'erster Tag mit Stoff');
    await tage.first().locator('input[type="checkbox"]').check();
    pruef(await warte(() => sql(`select lernplaene -> 0 -> 'tage' -> 0 ->> 'erledigt' from dranbleiben where user_id = '${A}'`) === 'true'), 'Tag abgehakt (gespeichert)');

    console.log('6 Ohne Schalter (p109.b, kein Tester)');
    const o = await login(b, 'p109.b', PW);
    seiten.push(o);
    await o.goto(B + '/uebungen');
    pruef((await o.locator('[data-test^="einstieg-"]').count()) === 0, 'keine Einstiege auf /uebungen');
    pruef((await o.locator('a[href="/uebungen/probeschularbeit"], a[href="/uebungen/notenrechner"], a[href="/uebungen/dranbleiben"]').count()) === 0, 'nichts im Menü');
    for (const s of ['probeschularbeit', 'notenrechner', 'dranbleiben']) {
      await o.goto(B + '/uebungen/' + s);
      pruef((await o.locator('[data-abgeschaltet]').count()) === 1, `/uebungen/${s}: abgeschaltet`);
    }
    await o.goto(B + '/pruefungen/' + PR);
    pruef((await o.locator('main').innerText()).includes('P109 Schularbeit'), 'Prüfung sichtbar');
    pruef((await o.locator('[data-test="probe-knopf"], [data-test="lernplan-knopf"]').count()) === 0, 'keine Knöpfe für Probeschularbeit und Lernplan');
    await o.goto(B + '/');
    pruef((await o.locator('[data-test="heute-tagesziel"]').count()) === 0, '„Heute“ ohne Tagesziel');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

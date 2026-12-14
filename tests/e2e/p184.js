// p184 · „Prepped arbeitet mit dir“ Nr. 3, 8, 9 – Schalter „feld_sofort“, „naechster_schritt“, „selbst_einschaetzen“
//   components/ueben/* (FeldSofort, NaechsterSchritt, SelbstEinschaetzen), lib/naechster-schritt.ts (+ -server.ts),
//   eingebaut in components/bloecke/Uebungen.tsx, Mathe.tsx, BloeckeAnzeige.tsx (Quiz), app/uebungen/[id]/SetAnsicht.tsx,
//   app/uebungen/fehlerheft/training/TrainingTeile.tsx, app/uebungen/probeschularbeit/[id]/ProbeAnsicht.tsx, app/layout.tsx
// Vorbereitung per SQL: Übungsset für schueler.a (Lückentext 2 Lücken, Rechnen 6 · 7, Quiz 2 Fragen; Thema Integralrechnung),
//   eine laufende und eine abgegebene Probeschularbeit, ein Quiz auf der Lernseite (wie p160)
// 1 Feld sofort (Übungsset, Übungsmodus): falsche Lücke beim Verlassen orange + „nochmal schauen“ ohne Lösung, richtige grün,
//   leeres Feld nichts, Weitertippen nimmt die Markierung weg, Rechenfeld ebenso; nach „Prüfen“ nur die normale Auswertung
//   (kein doppelter Hinweis neben „Warum falsch?“); Screenshot hell
// 2 Vorher schätzen + Ergebniskarte im Übungsmodus: 😬 tippen → kompakte Zeile; alles prüfen (4 von 5) → Karte mit
//   „du kannst mehr, als du denkst“ und genau einem Vorschlag „Nochmal mit neuen Zahlen“ (neue Zahlen beim Rechnen kommen
//   über zahlenRunde); Runde 2 mit 😎 und 5 von 5 → „Nächstes Thema: Lineare Funktionen“; Runde 3 überspringen,
//   2 von 5 → Fehler-Vorschlag (Fehlerheft/Fehler-Training) und kein Vergleich; Einschätzung im Browser gemerkt
// 3 Prüfungsmodus des Sets: keine Feld-Rückmeldung, keine Einschätzung; nach Abgabe Ergebniskarte mit Vorschlag
// 4 Probeschularbeit: laufend keine Feld-Rückmeldung; abgegeben → Vorschlag „Fehler wiederholen“ auf der Ergebniskarte
// 5 Lernseite: Quiz ausgewertet → ein Vorschlag (alles richtig → nächstes Thema; 1 von 2 → „Nochmal“ setzt das Quiz zurück)
// 6 Dunkel, Handy (390 px, kein waagrechtes Scrollen), reduzierte Bewegung (kein data-bewegt); Screenshots
// 7 Schalter aus: kein Feld-Hinweis, keine Einschätzung, keine Karte im Übungsmodus, kein Vorschlag (Set-Prüfung, Quiz, Probe)
// Am Ende: Testdaten weg, Schalter (auch probeschularbeit, mitdenken – schueler.a ist kein Tester) wieder auf „tester“.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P184_BILDER || path.join(__dirname, 'shots');
const ALEX = '/mnt/project-files/interaktiv-ausbau/ueben/';
let ok = 0, fail = 0;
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
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const SCHALTER = ['feld_sofort', 'naechster_schritt', 'selbst_einschaetzen'];
// dazu für die Dauer des Tests (schueler.a ist kein Tester): Probeschularbeit und „Warum falsch?“ (mitdenken)
const DAZU = ['probeschularbeit', 'mitdenken'];
const A = sql(`select id from "user" where username = 'schueler.a'`);
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
fs.mkdirSync(SHOTS, { recursive: true });
let alexOk = true;
try { fs.mkdirSync(ALEX, { recursive: true }); } catch { alexOk = false; }

const q = (x) => JSON.stringify(x).replace(/'/g, "''");
const SET_BLOECKE = q([
  { id: 'p184-luecke', typ: 'lueckentext', titel: 'P184 Lücken', text: 'Die Hauptstadt von Österreich ist [[Wien]] und 2 + 2 ist [[4]].' },
  { id: 'p184-rechnen', typ: 'rechnen', titel: 'P184 Rechnen', aufgaben: [{ frage: 'Was ist 6 · 7?', variablen: [], ergebnis: '6*7', einheit: '', stellen: 0, loesung: '6 · 7 = 42' }] },
  {
    id: 'p184-quiz', typ: 'quiz', titel: 'P184 Quiz', fragen: [
      { frage: 'P184 Welche Zahl ist gerade?', antworten: ['3', '4'], richtig: 1, erklaerung: '' },
      { frage: 'P184 Welche Farbe hat der Himmel?', antworten: ['Blau', 'Grün'], richtig: 0, erklaerung: '' },
    ],
  },
]);
const SEITE_BLOECKE = q([
  {
    id: 'p184-sq', typ: 'quiz', titel: 'P184 Seiten-Quiz', fragen: [
      { frage: 'P184 2 · 3 = ?', antworten: ['6', '5'], richtig: 0, erklaerung: '' },
      { frage: 'P184 10 − 4 = ?', antworten: ['7', '6'], richtig: 1, erklaerung: '' },
    ],
  },
]);
const PROBE_BLOECKE = q([{ id: 'p184-pl', typ: 'lueckentext', titel: 'P184 Probe', text: 'Die Ableitung von x² ist [[2x]].' }]);
const PROBE_AUFGABEN = q([{ nr: 1, blockId: 'p184-pl', typ: 'lueckentext', titel: 'P184 Probe', teile: 1, proTeil: 2, punkte: 2 }]);
const PROBE_ERGEBNIS = q({
  aufgaben: [
    { nr: 1, titel: 'P184 A', typ: 'quiz', punkte: 2, max: 4, fehler: [] },
    { nr: 2, titel: 'P184 B', typ: 'rechnen', punkte: 3, max: 3, fehler: [] },
    { nr: 3, titel: 'P184 C', typ: 'lueckentext', punkte: 1, max: 3, fehler: [] },
  ],
  prozent: 60,
  hinweis: '',
});

function aufraeumen() {
  sql(`delete from uebungsset where titel like 'P184%'`);
  sql(`delete from fehlerheft where user_id = '${A}' and (frage like '%P184%' or frage like '%Hauptstadt von Österreich%' or frage like '%6 · 7%')`);
  sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p184%'), '[]'::jsonb) where ${SEITE_SQL}`);
}
const setAnlegen = (titel) =>
  sql(`insert into uebungsset (user_id, titel, fach, themen, arten, schwierigkeit, anzahl, bloecke, status) values ('${A}', '${titel}', 'mathematik', '["mathematik/integralrechnung"]', '["lueckentext","rechnen","quiz"]', 'gemischt', 5, '${SET_BLOECKE}', 'fertig') returning id`).split('\n')[0];
function probeAnlegen(abgegeben) {
  const set = sql(`insert into uebungsset (user_id, titel, fach, themen, arten, schwierigkeit, anzahl, bloecke, status, fokus) values ('${A}', 'P184 Probeschularbeit', 'mathematik', '["mathematik/integralrechnung"]', '["lueckentext"]', 'schwer', 1, '${PROBE_BLOECKE}', 'fertig', 'probeschularbeit') returning id`).split('\n')[0];
  return abgegeben
    ? sql(`insert into probeschularbeit (user_id, set_id, fach, minuten, schluessel, aufgaben, max_punkte, status, gestartet_am, abgegeben_am, punkte, note, ergebnis) values ('${A}', ${set}, 'mathematik', 20, '[88,75,63,50]', '${PROBE_AUFGABEN}', 10, 'abgegeben', now() - interval '30 minutes', now(), 6, 4, '${PROBE_ERGEBNIS}') returning id`).split('\n')[0]
    : sql(`insert into probeschularbeit (user_id, set_id, fach, minuten, schluessel, aufgaben, max_punkte, status, gestartet_am) values ('${A}', ${set}, 'mathematik', 20, '[88,75,63,50]', '${PROBE_AUFGABEN}', 2, 'offen', now()) returning id`).split('\n')[0];
}

/** Stufe der Schalter über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert, liste = SCHALTER) {
  for (const K of liste) {
    await admin.goto(B + '/admin/tester');
    const sel = admin.locator(`select[name="stufe-${K}"]`);
    if ((await sel.inputValue()) === wert) continue;
    await sel.selectOption(wert);
    await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  }
  await admin.waitForTimeout(300);
}
/** Bild an beide Stellen (shots/ und Alex' Ordner) */
async function bild(p, name, el = null) {
  const datei = path.join(SHOTS, `p184-${name}.png`);
  if (el) {
    const vp = p.viewportSize();
    await p.setViewportSize({ width: vp.width, height: 2400 });
    await p.waitForTimeout(300);
    await el.screenshot({ path: datei });
    await p.setViewportSize(vp);
  } else await p.screenshot({ path: datei, fullPage: true });
  if (alexOk) try { fs.copyFileSync(datei, ALEX + name + '.png'); } catch { alexOk = false; }
}
const luecke = (p, i) => p.locator('.bk-lueckentext input.bk-luecke').nth(i);
const zahl = (p) => p.locator('.bk-rechnen input.bk-zahl').first();
async function setOeffnen(p, id) {
  await p.goto(B + '/uebungen/' + id);
  await p.locator('.bk-lueckentext').waitFor({ timeout: 15000 });
  await p.waitForTimeout(400);
}
/** Eine ganze Runde im Übungsmodus: Lücken, Rechnen, Quiz (antworten = Index je Frage) */
async function runde(p, l1, l2, z, quiz) {
  await luecke(p, 0).fill(l1); await luecke(p, 1).fill(l2);
  await p.locator('.bk-lueckentext').getByRole('button', { name: 'Prüfen', exact: true }).click();
  await zahl(p).fill(z);
  await p.locator('.bk-rechnen').getByRole('button', { name: 'Prüfen', exact: true }).click();
  for (let i = 0; i < quiz.length; i++) await p.locator('.bk-quiz li').nth(i).locator('.bk-antwort').nth(quiz[i]).click();
  await p.locator('.bk-quiz').getByRole('button', { name: 'Auswerten', exact: true }).click();
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  sql(`update stoff_seite set bloecke = bloecke || '${SEITE_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const SET = setAnlegen('P184 Übungsset');
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle', [...SCHALTER, ...DAZU]);
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);

    console.log('1 Feld meldet sich sofort');
    await setOeffnen(s, SET);
    pruef(await s.evaluate(() => document.documentElement.hasAttribute('data-feld-sofort')), '<html data-feld-sofort> gesetzt');
    await luecke(s, 0).fill('Graz');
    await luecke(s, 0).press('Tab');
    pruef(await warte(async () => (await luecke(s, 0).getAttribute('class')).includes('feld-schauen'), 3000), 'falsche Lücke: oranger Rand beim Verlassen');
    const hinweis = s.locator('.bk-lueckentext .feld-sofort-hinweis[data-zustand="schauen"]');
    pruef((await hinweis.count()) === 1 && (await hinweis.innerText()) === 'nochmal schauen', '„nochmal schauen“ neben dem Feld');
    pruef(!(await s.locator('.bk-lueckentext').innerText()).includes('Wien'), 'die Lösung wird nicht verraten');
    pruef((await luecke(s, 1).getAttribute('class')).match(/feld-/) === null, 'leeres Feld: keine Markierung');
    await luecke(s, 0).fill('Gra');
    pruef(!(await luecke(s, 0).getAttribute('class')).includes('feld-'), 'Weitertippen nimmt die Markierung weg');
    await luecke(s, 0).fill('Wien');
    await luecke(s, 1).focus();
    pruef(await warte(async () => (await luecke(s, 0).getAttribute('class')).includes('feld-ok'), 3000), 'richtige Lücke: grün');
    pruef((await s.locator('.bk-lueckentext .feld-sofort-hinweis[data-zustand="ok"] .sr-only').count()) === 1, 'grün: „sieht gut aus“ nur für Bildschirmleser');
    await luecke(s, 1).fill('5');
    await zahl(s).focus();
    await zahl(s).fill('41');
    await zahl(s).press('Tab');
    pruef(await warte(async () => (await zahl(s).getAttribute('class')).includes('feld-schauen'), 3000), 'Rechenfeld 41 statt 42: orange');
    await bild(s, '01-feld-sofort-luecke-und-zahl-hell', s.locator('.bk-seite'));
    const farbe = await luecke(s, 1).evaluate((e) => getComputedStyle(e).borderTopColor);
    pruef(farbe !== 'rgba(0, 0, 0, 0)', `oranger Rand sichtbar (${farbe})`);
    await s.locator('.bk-lueckentext').getByRole('button', { name: 'Prüfen', exact: true }).click();
    await s.waitForTimeout(400);
    pruef((await s.locator('.bk-lueckentext .feld-sofort-hinweis').count()) === 0 && !(await luecke(s, 1).getAttribute('class')).includes('feld-'), 'nach „Prüfen“: keine Sofort-Markierung mehr');
    pruef((await luecke(s, 1).getAttribute('class')).includes('falsch'), 'nach „Prüfen“: normale Auswertung (falsch)');
    pruef((await s.locator('.bk-lueckentext .warum-falsch').count()) === 1, 'nach „Prüfen“: „Warum falsch?“ an der falschen Lücke – statt „nochmal schauen“, nicht zusätzlich');

    console.log('2 Vorher schätzen + Ergebniskarte im Übungsmodus');
    await setOeffnen(s, SET);
    const frage = s.locator('[data-test="selbst-frage"]');
    pruef((await frage.count()) === 1 && (await frage.innerText()).includes('Wie sicher fühlst du dich?'), 'Frage vor dem Start');
    pruef((await frage.locator('button[data-gefuehl]').count()) === 3, 'drei Knöpfe 😬 🙂 😎');
    await bild(s, '02-selbst-einschaetzen-frage-hell', frage.locator('xpath=ancestor::section[1]'));
    await frage.locator('button[data-gefuehl="unsicher"]').click();
    pruef((await s.locator('[data-test="selbst-gewaehlt"]').innerText()).includes('unsicher'), 'gewählt: kompakte Zeile');
    pruef((await s.evaluate((id) => localStorage.getItem('prepped-einschaetzung:set:' + id), SET) || '').includes('"unsicher"'), 'im Browser gemerkt (pro Set)');
    pruef((await s.locator('[data-test="ueben-ergebnis"]').count()) === 0, 'noch keine Ergebniskarte');
    await runde(s, 'Wien', '4', '42', [1, 1]);
    const karte = s.locator('[data-test="ueben-ergebnis"]');
    pruef(await warte(async () => (await karte.count()) === 1), 'alles geprüft: Ergebniskarte im Übungsmodus');
    pruef((await karte.innerText()).includes('4 von 5 richtig'), `Ergebnis 4 von 5 (${(await karte.innerText()).split('\n')[0]})`);
    const vergleich = karte.locator('[data-test="selbst-vergleich"]');
    pruef((await vergleich.innerText()).includes('Du warst unsicher und hast 4 von 5 – du kannst mehr, als du denkst.'), 'Vergleich: „du kannst mehr, als du denkst“');
    pruef((await karte.locator('[data-test="naechster-schritt"]').count()) === 1, 'genau ein Vorschlag');
    pruef((await karte.locator('[data-test="naechster-schritt"]').getAttribute('data-art')) === 'nochmal', 'knapp → „Nochmal“');
    pruef((await karte.locator('[data-test="schritt-knopf"]').innerText()) === 'Nochmal mit neuen Zahlen', 'Knopf „Nochmal mit neuen Zahlen“');
    await bild(s, '03-ergebnis-knapp-nochmal-hell', karte);
    await karte.locator('[data-test="schritt-knopf"]').click();
    pruef(await warte(async () => (await s.locator('[data-test="ueben-ergebnis"]').count()) === 0, 3000), 'Nochmal: Karte weg, neue Runde');
    pruef((await luecke(s, 0).inputValue()) === '' && (await s.locator('[data-test="selbst-frage"]').count()) === 1, 'neue Runde: Felder leer, Einschätzung neu');

    await s.locator('[data-test="selbst-frage"] button[data-gefuehl="sicher"]').click();
    await runde(s, 'Wien', '4', '42', [1, 0]);
    pruef(await warte(async () => (await karte.count()) === 1), 'Runde 2: Karte');
    pruef((await karte.innerText()).includes('5 von 5 richtig') && (await vergleich.innerText()).includes('Du warst sicher – zu Recht: 5 von 5.'), 'Runde 2: 5 von 5, „zu Recht“');
    const weiter = karte.locator('[data-test="naechster-schritt"]');
    pruef((await weiter.getAttribute('data-art')) === 'weiter' && (await weiter.innerText()).includes('Nächstes Thema: Lineare Funktionen'), `100 % → „Nächstes Thema: Lineare Funktionen“ (${(await weiter.innerText()).replace(/\s+/g, ' ')})`);
    pruef((await weiter.locator('a').getAttribute('href')) === '/mathematik/lineare-funktionen', 'Knopf führt zum nächsten Thema');
    await bild(s, '04-ergebnis-alles-richtig-naechstes-thema-hell', karte);

    await s.locator('.uebung-leiste').getByRole('button', { name: 'Üben', exact: true }).click();
    await s.waitForTimeout(500);
    await s.locator('[data-test="selbst-ueberspringen"]').click();
    pruef((await s.locator('[data-test="selbst-frage"]').count()) === 0, 'Überspringen: Frage weg');
    await runde(s, 'Graz', '5', '42', [0, 0]);
    pruef(await warte(async () => (await karte.count()) === 1), 'Runde 3: Karte');
    pruef((await karte.locator('[data-test="selbst-vergleich"]').count()) === 0, 'übersprungen: kein Vergleich');
    const f = karte.locator('[data-test="naechster-schritt"]');
    pruef((await f.getAttribute('data-art')) === 'fehler' && (await f.innerText()).includes('3 Fehler sind im Fehlerheft'), `Fehler → „3 Fehler sind im Fehlerheft …“ (${(await f.innerText()).replace(/\s+/g, ' ')})`);
    pruef(/^\/uebungen\/fehlerheft(\/training)?\?fach=mathematik$/.test(await f.locator('a').getAttribute('href')), `Knopf ins Fehlerheft/Fehler-Training (${await f.locator('a').getAttribute('href')})`);
    await bild(s, '05-ergebnis-fehler-wiederholen-hell', karte);

    console.log('3 Prüfungsmodus des Sets');
    await setOeffnen(s, SET);
    await s.locator('.uebung-leiste').getByRole('button', { name: 'Prüfungsmodus starten' }).click();
    await s.locator('.uebung-uhr').waitFor({ timeout: 5000 });
    pruef((await s.locator('[data-test="selbst-frage"], [data-test="selbst-gewaehlt"]').count()) === 0, 'Prüfungsmodus: keine Einschätzung');
    await luecke(s, 0).fill('Graz');
    await luecke(s, 0).press('Tab');
    await zahl(s).fill('1');
    await zahl(s).press('Tab');
    await s.waitForTimeout(400);
    pruef((await s.locator('.feld-ok, .feld-schauen, .feld-sofort-hinweis').count()) === 0, 'Prüfungsmodus: keine Feld-Rückmeldung');
    await s.locator('.uebung-leiste').getByRole('button', { name: 'Abgeben', exact: true }).click();
    await s.waitForTimeout(300);
    const pk = s.locator('section.uebung-ergebnis').first();
    pruef(await warte(async () => (await pk.locator('[data-test="naechster-schritt"]').count()) === 1), 'nach der Abgabe: Ergebniskarte mit einem Vorschlag');
    pruef((await s.locator('[data-test="ueben-ergebnis"]').count()) === 0, 'keine zweite Karte (Übungsmodus) im Prüfungsmodus');

    console.log('4 Probeschularbeit');
    const PL = probeAnlegen(false);
    await s.goto(B + '/uebungen/probeschularbeit/' + PL);
    await s.locator('[data-test="probe-laeuft"]').waitFor({ timeout: 15000 });
    await luecke(s, 0).fill('x');
    await luecke(s, 0).press('Tab');
    await s.waitForTimeout(400);
    pruef((await s.locator('.feld-ok, .feld-schauen, .feld-sofort-hinweis').count()) === 0, 'laufende Probeschularbeit: keine Feld-Rückmeldung');
    const PA = probeAnlegen(true);
    await s.goto(B + '/uebungen/probeschularbeit/' + PA);
    const pe = s.locator('[data-test="probe-ergebnis"]');
    await pe.waitFor({ timeout: 15000 });
    const ps = pe.locator('[data-test="naechster-schritt"]');
    pruef((await ps.count()) === 1 && (await ps.getAttribute('data-art')) === 'fehler', 'Probe abgegeben: Vorschlag „Fehler“');
    pruef((await ps.innerText()).includes('2 Fehler sind im Fehlerheft'), `2 Aufgaben mit verlorenen Punkten (${(await ps.innerText()).replace(/\s+/g, ' ')})`);
    await bild(s, '06-probeschularbeit-ergebnis-hell', pe);

    console.log('5 Lernseite: Quiz');
    await s.goto(B + SEITE);
    const sq = s.locator('section.bk-quiz', { hasText: 'P184 Seiten-Quiz' });
    await sq.waitFor({ timeout: 15000 });
    await sq.locator('li').nth(0).locator('.bk-antwort').nth(0).click();
    await sq.locator('li').nth(1).locator('.bk-antwort').nth(1).click();
    await sq.getByRole('button', { name: 'Auswerten', exact: true }).click();
    const qs = sq.locator('[data-test="naechster-schritt"]');
    pruef(await warte(async () => (await qs.count()) === 1), 'Quiz ausgewertet: ein Vorschlag');
    pruef((await qs.innerText()).includes('Nächstes Thema: Lineare Funktionen'), `2 von 2 → nächstes Thema (${(await qs.innerText()).replace(/\s+/g, ' ')})`);
    await bild(s, '07-lernseite-quiz-naechstes-thema-hell', sq);
    await sq.getByRole('button', { name: 'Nochmal', exact: true }).first().click();
    await sq.locator('li').nth(0).locator('.bk-antwort').nth(0).click();
    await sq.locator('li').nth(1).locator('.bk-antwort').nth(0).click();
    await sq.getByRole('button', { name: 'Auswerten', exact: true }).click();
    pruef(await warte(async () => (await qs.getAttribute('data-art').catch(() => '')) === 'nochmal'), '1 von 2 → „Nochmal“');
    await qs.locator('[data-test="schritt-knopf"]').click();
    pruef((await sq.locator('[data-test="naechster-schritt"]').count()) === 0 && (await sq.getByRole('button', { name: 'Auswerten', exact: true }).count()) === 1, '„Nochmal“ setzt das Quiz zurück');

    console.log('6 Dunkel, Handy, reduzierte Bewegung');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: 'reduce', isMobile: true, hasTouch: true });
    seiten.push(h);
    await setOeffnen(h, SET);
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    pruef((await h.locator('[data-test="selbst-frage"], [data-test="selbst-gewaehlt"]').count()) === 1, 'Handy: Einschätzung da');
    await bild(h, '08-selbst-einschaetzen-handy-dunkel');
    const sel = h.locator('[data-test="selbst-gewaehlt"]');
    if (await sel.count()) await sel.getByRole('button').click();
    await h.locator('[data-test="selbst-frage"] button[data-gefuehl="mittel"]').click();
    await luecke(h, 0).fill('Linz');
    await luecke(h, 1).focus();
    await h.waitForTimeout(300);
    pruef((await luecke(h, 0).getAttribute('class')).includes('feld-schauen'), 'Handy: Feld meldet sich');
    await bild(h, '09-feld-sofort-handy-dunkel', h.locator('.bk-lueckentext'));
    await runde(h, 'Wien', '4', '42', [1, 0]);
    const hk = h.locator('[data-test="ueben-ergebnis"]');
    pruef(await warte(async () => (await hk.count()) === 1), 'Handy: Ergebniskarte');
    pruef((await hk.locator('[data-test="naechster-schritt"]').getAttribute('data-bewegt')) === null, 'reduzierte Bewegung: kein Einblenden');
    pruef((await hk.locator('[data-test="selbst-vergleich"]').innerText()).includes('halbwegs sicher'), 'Handy: Vergleich „halbwegs sicher“');
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 391, `Handy: kein waagrechtes Scrollen (${breit} px)`);
    const kn = await hk.locator('[data-test="schritt-knopf"]').evaluate((e) => e.getBoundingClientRect().height);
    pruef(kn >= 34, `Handy: Knopf groß genug (${Math.round(kn)} px)`);
    const fa = await hk.locator('.naechster-schritt').evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    pruef(fa[0] !== fa[1], `dunkel: Text ${fa[0]} auf ${fa[1]}`);
    await hk.scrollIntoViewIfNeeded();
    await bild(h, '10-ergebnis-handy-dunkel', hk);
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await setOeffnen(d, SET);
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await luecke(d, 0).fill('Graz'); await luecke(d, 1).fill('4'); await zahl(d).focus();
    await d.waitForTimeout(300);
    await bild(d, '11-feld-sofort-dunkel', d.locator('.bk-seite'));
    await d.goto(B + '/uebungen/probeschularbeit/' + PA);
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await d.locator('[data-test="probe-ergebnis"]').waitFor({ timeout: 15000 });
    await bild(d, '12-probeschularbeit-ergebnis-dunkel', d.locator('[data-test="probe-ergebnis"]'));

    console.log('7 Schalter aus');
    await stufe(admin, 'aus');
    await setOeffnen(s, SET);
    pruef(!(await s.evaluate(() => document.documentElement.hasAttribute('data-feld-sofort'))), 'aus: kein data-feld-sofort');
    pruef((await s.locator('[data-test="selbst-frage"], [data-test="selbst-gewaehlt"]').count()) === 0, 'aus: keine Einschätzung');
    await luecke(s, 0).fill('Graz');
    await luecke(s, 0).press('Tab');
    await s.waitForTimeout(400);
    pruef((await s.locator('.feld-ok, .feld-schauen, .feld-sofort-hinweis').count()) === 0, 'aus: keine Feld-Rückmeldung');
    await runde(s, 'Wien', '4', '42', [1, 0]);
    await s.waitForTimeout(800);
    pruef((await s.locator('[data-test="ueben-ergebnis"], [data-test="naechster-schritt"]').count()) === 0, 'aus: keine Ergebniskarte im Übungsmodus (wie vorher)');
    await s.goto(B + '/uebungen/probeschularbeit/' + PA);
    await s.locator('[data-test="probe-ergebnis"]').waitFor({ timeout: 15000 });
    pruef((await s.locator('[data-test="naechster-schritt"]').count()) === 0, 'aus: Probeschularbeit ohne Vorschlag');
    await s.goto(B + SEITE);
    await sq.waitFor({ timeout: 15000 });
    await sq.locator('li').nth(0).locator('.bk-antwort').nth(0).click();
    await sq.getByRole('button', { name: 'Auswerten', exact: true }).click();
    await s.waitForTimeout(500);
    pruef((await sq.locator('[data-test="naechster-schritt"]').count()) === 0, 'aus: Quiz ohne Vorschlag');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
    if (!alexOk) console.log('  (Hinweis: Screenshot-Ordner für Alex nicht erreichbar – Bilder nur in shots/)');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    aufraeumen();
    for (const K of [...SCHALTER, ...DAZU]) sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

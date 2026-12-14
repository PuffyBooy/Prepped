// Fehler-Training (Schalter „fehler_training“) · Wiederholen nach Leitner im Fehlerheft und „Ähnliche Aufgaben“ mit KI
//   lib/fehler-training.ts, app/uebungen/fehlerheft/training/, app/uebungen/fehlerheft/page.tsx, app/Heute.tsx,
//   KI-Set über setBauen (lib/uebungen.ts, Mock: tests/e2e/mock.js „P163“, Prompt nach mock-fehlertraining.json)
// 1 Fehlerheft (schueler.a, Einträge per SQL): Karte „Heute dran: 4 Fehler“, Stufe je Eintrag (2/4, wieder am …),
//   kein „Alle üben“ mehr
// 2 Startseite: kleine Zeile „4 Fehler wiederholen“
// 3 Training: „1 von 4“ · Rechnen richtig (neue Zahlen) → Stufe 1, fällig morgen · Lückentext falsch → Stufe 0, morgen,
//   wie_oft +1, neue Antwort, kein zweiter Eintrag · Stufe 4 richtig → gelernt (erledigt) · Überspringen · Zusammenfassung
// 4 Fällig-Logik über SQL-Zeitverschiebung: einen Tag zurück → wieder dran; Rechnen nochmal richtig → Stufe 2, in 3 Tagen;
//   „Diese Woche gelernt: 1“
// 5 KI mit mind14 = null: „Ähnliche Aufgaben“ und „3 ähnliche Aufgaben“ zeigen den Hinweis, kein Set; Training geht
// 6 KI mit mind14 = true: Set mit fokus „fehlertraining“ (gruppierte Fehler im Prompt) wird gebaut und geöffnet;
//   je Eintrag fokus „fehlertraining:<id>“
// 7 Handy-Breite (390 px) und dunkel
// 8 Schalter aus: Fehlerheft wie vorher („Alle üben“, keine Stufen), Training-Seite abgeschaltet, keine Zeile auf der Startseite
// Am Ende: eigene Einträge und Sets weg, mind14 und KI-Einwilligung wie vorher, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = path.join(__dirname, 'shots');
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
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const bild = async (p, name, opt = {}) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, `p163-${name}.png`), ...opt }); };

const K = 'fehler_training';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const A = sql(`select id from "user" where username = 'schueler.a'`);
const MIND14_VORHER = sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`);
const EINW_VORHER = sql(`select coalesce((select version from ki_einwilligung where user_id = '${A}'), '')`);
const SET_VORHER = Number(sql(`select coalesce(max(id), 0) from uebungsset`));
const MOCK = __dirname + '/mock-fehlertraining.json';
const weg = () => {
  sql(`delete from fehlerheft where user_id = '${A}' and schluessel like 'p163-%'`);
  sql(`delete from uebungsset where user_id = '${A}' and id > ${SET_VORHER} and fokus like 'fehlertraining%'`);
};
/** Mitternacht (Wien) in n Tagen als Datum „JJJJ-MM-TT“ – so rechnet lib/fehler-training.ts faellig_am */
const tagIn = (n) => sql(`select ((now() at time zone 'Europe/Vienna')::date + ${n})::text`);
const faelligTag = (s) => sql(`select coalesce((faellig_am at time zone 'Europe/Vienna')::text, 'null') from fehlerheft where user_id = '${A}' and schluessel = '${s}'`);
const zeile = (s, spalten) => sql(`select ${spalten} from fehlerheft where user_id = '${A}' and schluessel = '${s}'`);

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

const j = (o) => JSON.stringify(o).replace(/'/g, "''");
const BLOCK_RECHNEN = j({ id: 'p163-r', typ: 'rechnen', titel: '', aufgaben: [{ frage: 'Berechne {a} − ({b} − 7)', variablen: [{ name: 'a', min: 2, max: 9, schritt: 1 }, { name: 'b', min: 2, max: 9, schritt: 1 }], ergebnis: 'a-(b-7)', einheit: '', stellen: 0, loesung: '', tipps: ['Minus vor der Klammer!'] }] });
const BLOCK_WIEN = j({ id: 'p163-w', typ: 'lueckentext', titel: '', text: 'P163 Die Hauptstadt von Österreich ist [[Wien]].' });
const BLOCK_WUERFEL = j({ id: 'p163-u', typ: 'lueckentext', titel: '', text: 'P163 Ein [[Würfel]] hat sechs Flächen.' });
const BLOCK_QUIZ = j({ id: 'p163-q', typ: 'quiz', titel: '', fragen: [{ frage: 'P163 Was ist $2 \\cdot (-3)$?', antworten: ['6', '−6', '−5'], richtig: 1, erklaerung: 'Plus mal minus ist minus.' }] });
const BLOCK_SPANISCH = j({ id: 'p163-s', typ: 'richtigfalsch', titel: '', aussagen: [{ aussage: 'P163 „Él está en casa“ – está schreibt man mit Akzent.', richtig: true, erklaerung: 'estar: está.' }] });

function anlegen() {
  sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, titel, frage, deine, loesung, block, fehlerart, wie_oft, stufe, faellig_am) values
    ('${A}', 'p163-r', 'p163', 'mathematik', 'Lineare Funktionen · Klammern', 'Berechne 8 − (5 − 7)', '6', '10', '${BLOCK_RECHNEN}'::jsonb, 'vorzeichen', 3, 0, null),
    ('${A}', 'p163-w', 'p163', 'mathematik', 'Allgemeinwissen', 'P163 Die Hauptstadt von Österreich ist ___.', 'Graz', 'Wien', '${BLOCK_WIEN}'::jsonb, 'verwechslung', 2, 0, null),
    ('${A}', 'p163-u', 'p163', 'mathematik', 'Geometrie · Körper', 'P163 Ein ___ hat sechs Flächen.', 'Wurfel', 'Würfel', '${BLOCK_WUERFEL}'::jsonb, 'rechtschreibung', 1, 4, null),
    ('${A}', 'p163-q', 'p163', 'mathematik', 'Lineare Funktionen · Klammern', 'P163 Was ist 2 · (−3)?', '6', '−6', '${BLOCK_QUIZ}'::jsonb, 'vorzeichen', 1, 2, now() + interval '3 days'),
    ('${A}', 'p163-s', 'p163', 'spanisch', 'Verben: estar', 'P163 „Él está en casa“ – está schreibt man mit Akzent.', 'falsch', 'richtig', '${BLOCK_SPANISCH}'::jsonb, 'akzente', 1, 0, null)`);
}

/** Rechenaufgabe im Training richtig lösen (Zahlen aus der Angabe lesen) */
async function rechnenRichtig(s) {
  const r = s.locator('.ft-aufgabe section.bk-rechnen');
  await r.waitFor({ timeout: 10000 });
  const angabe = await r.locator('ol > li').first().innerText();
  const m = /Berechne (\d+) − \((\d+) − 7\)/.exec(angabe);
  await r.locator('input.bk-zahl').fill(m ? String(Number(m[1]) - (Number(m[2]) - 7)) : '0');
  await r.getByRole('button', { name: 'Prüfen', exact: true }).click();
  return m ? `${m[1]} − (${m[2]} − 7)` : '?';
}
const rueck = (s) => s.locator('[data-test="ft-rueck"]');

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  weg();
  try { fs.unlinkSync(MOCK); } catch {}
  anlegen();
  sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Fehlerheft: „Heute dran“ und Stufen');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + '/uebungen/fehlerheft');
    const karte = s.locator('[data-test="ft-karte"]');
    await karte.waitFor({ timeout: 10000 });
    pruef((await karte.locator('h2').innerText()).includes('Heute dran: 4 Fehler'), `Karte: „${(await karte.locator('h2').innerText()).replace(/\s+/g, ' ')}“`);
    pruef((await karte.locator('[data-test="ft-dran"]').innerText()) === '4', 'Zahl „heute dran“: 4 (der Eintrag in 3 Tagen zählt nicht)');
    pruef((await karte.locator('[data-beta]').count()) === 1, 'Beta-Abzeichen');
    pruef((await s.locator('.uebung-leiste').count()) === 0, 'kein „Alle üben“ mehr – die Karte ersetzt es');
    const quizEintrag = s.locator('li.fehler-eintrag', { hasText: 'P163 Was ist' });
    const qStufe = (await quizEintrag.locator('[data-test="ft-stufe"]').innerText()).replace(/\s+/g, ' ');
    pruef(qStufe.includes('Stufe 2/4') && qStufe.includes('wieder am'), `Stufe je Eintrag: „${qStufe}“`);
    pruef((await quizEintrag.locator('.ft-punkte i.an').count()) === 2, 'zwei von vier Punkten gefüllt');
    pruef((await s.locator('li.fehler-eintrag', { hasText: 'Berechne 8' }).locator('[data-test="ft-stufe"]').innerText()).includes('heute dran'), 'neuer Eintrag: Stufe 0, heute dran');
    pruef((await s.locator('[data-test="ft-aehnlich-eintrag"]').count()) === 5, 'je Eintrag „3 ähnliche Aufgaben“');
    await bild(s, '1-fehlerheft-heute-dran', { fullPage: false });

    console.log('2 Startseite');
    await s.goto(B + '/');
    const zeileStart = s.locator('[data-test="heute-fehler-training"]');
    pruef(await warte(async () => (await zeileStart.count()) === 1, 8000), 'Startseite: Zeile „Heute dran“');
    pruef((await zeileStart.innerText()).includes('4 Fehler wiederholen'), `Text: „${(await zeileStart.innerText()).replace(/\s+/g, ' ')}“`);
    await zeileStart.click();
    await s.waitForURL(/\/uebungen\/fehlerheft\/training/, { timeout: 10000 });

    console.log('3 Training');
    const fort = s.locator('[data-test="ft-fortschritt"]');
    await fort.waitFor({ timeout: 10000 });
    pruef((await fort.innerText()) === '1 von 4', `Fortschritt „${await fort.innerText()}“`);
    // a) Rechnen richtig – mit neuen Zahlen
    const zahlen = await rechnenRichtig(s);
    await rueck(s).waitFor({ timeout: 8000 });
    pruef((await rueck(s).innerText()).includes('Richtig!') && (await rueck(s).innerText()).includes('morgen'), `richtig: „${(await rueck(s).innerText()).replace(/\s+/g, ' ')}“ (${zahlen})`);
    pruef(zeile('p163-r', "stufe||'|'||richtig_serie||'|'||erledigt||'|'||(geuebt_am is not null)") === '1|1|false|true', 'Rechnen: Stufe 1, Serie 1, nicht erledigt, geübt');
    pruef(faelligTag('p163-r') === `${tagIn(1)} 00:00:00`, `Rechnen: fällig in 1 Tag (${faelligTag('p163-r')})`);
    await rueck(s).getByRole('button', { name: 'Weiter' }).click();
    // b) Lückentext falsch
    pruef((await fort.innerText()) === '2 von 4', '2 von 4');
    await s.locator('.ft-aufgabe input.bk-luecke').fill('Salzburg');
    await bild(s, '2-training-mittendrin');
    await s.locator('.ft-aufgabe').getByRole('button', { name: 'Prüfen', exact: true }).click();
    await rueck(s).waitFor({ timeout: 8000 });
    pruef((await rueck(s).innerText()).includes('Noch nicht') && (await rueck(s).innerText()).includes('Morgen'), 'falsch: „Noch nicht – morgen wieder“');
    pruef(zeile('p163-w', "stufe||'|'||wie_oft||'|'||deine||'|'||richtig_serie") === '0|3|Salzburg|0', `Lückentext: Stufe 0, wie_oft 3, neue Antwort (${zeile('p163-w', "stufe||'|'||wie_oft||'|'||deine")})`);
    pruef(faelligTag('p163-w') === `${tagIn(1)} 00:00:00`, 'Lückentext: morgen wieder');
    pruef(sql(`select count(*) from fehlerheft where user_id = '${A}' and frage like '%Hauptstadt%'`) === '1', 'kein zweiter Eintrag');
    await rueck(s).getByRole('button', { name: 'Weiter' }).click();
    // c) Stufe 4 richtig → gelernt
    pruef((await s.locator('.ft-stufe').first().innerText()).includes('Stufe 4/4'), 'dritter Fehler steht auf Stufe 4/4');
    await s.locator('.ft-aufgabe input.bk-luecke').fill('Würfel');
    await s.locator('.ft-aufgabe').getByRole('button', { name: 'Prüfen', exact: true }).click();
    await rueck(s).waitFor({ timeout: 8000 });
    pruef((await rueck(s).innerText()).includes('Gelernt!'), 'Stufe 4 richtig: „Gelernt!“');
    pruef(zeile('p163-u', "erledigt||'|'||stufe") === 'true|4', 'Eintrag erledigt (gelernt)');
    await rueck(s).getByRole('button', { name: 'Weiter' }).click();
    // d) überspringen
    pruef((await fort.innerText()) === '4 von 4', '4 von 4');
    await s.getByRole('button', { name: 'Überspringen' }).click();
    const fertig = s.locator('[data-test="ft-fertig"]');
    await fertig.waitFor({ timeout: 5000 });
    const sum = async (a) => (await fertig.locator(`li[data-ausgang="${a}"] b`).innerText());
    pruef((await sum('gelernt')) === '1' && (await sum('weiter')) === '1' && (await sum('morgen')) === '1' && (await sum('uebersprungen')) === '1', 'Zusammenfassung: 1 gelernt, 1 weiter, 1 morgen, 1 übersprungen');
    pruef((await fertig.innerText()).includes('Du hast 3 Fehler geübt'), 'Zusammenfassung: 3 Fehler geübt');
    await bild(s, '3-zusammenfassung');
    pruef(zeile('p163-s', "stufe||'|'||(faellig_am is null)") === '0|true', 'übersprungen: bleibt fällig');

    console.log('4 Fällig-Logik über Zeitverschiebung');
    await s.goto(B + '/uebungen/fehlerheft');
    pruef((await s.locator('[data-test="ft-dran"]').innerText()) === '1', 'gleich danach: nur der übersprungene ist dran');
    pruef((await s.locator('[data-test="ft-woche"]').innerText()) === '1', '„Diese Woche gelernt: 1“');
    sql(`update fehlerheft set faellig_am = faellig_am - interval '1 day' where user_id = '${A}' and schluessel like 'p163-%' and faellig_am is not null`);
    await s.reload();
    pruef((await s.locator('[data-test="ft-dran"]').innerText()) === '3', 'einen Tag später: 3 dran (Rechnen, Lückentext, übersprungen), Quiz noch nicht');
    await s.goto(B + '/uebungen/fehlerheft/training');
    await fort.waitFor({ timeout: 10000 });
    pruef((await fort.innerText()) === '1 von 3', `Training: ${await fort.innerText()}`);
    pruef((await s.locator('.ft-aufgabe').innerText()).includes('está'), 'zuerst der übersprungene (nie geübt)');
    await s.getByRole('button', { name: 'Überspringen' }).click();
    await rechnenRichtig(s);
    await rueck(s).waitFor({ timeout: 8000 });
    pruef(zeile('p163-r', "stufe||'|'||richtig_serie") === '2|2' && faelligTag('p163-r') === `${tagIn(3)} 00:00:00`, `Rechnen nochmal richtig: Stufe 2, in 3 Tagen (${faelligTag('p163-r')})`);
    pruef((await rueck(s).innerText()).includes('in 3 Tagen'), '„Kommt in 3 Tagen wieder.“');

    console.log('5 KI gesperrt (mind14 = null), Wiederholen geht');
    // erst jetzt ohne Antwort: dann liegt das Fenster „Bist du mindestens 14?“ (components/AlterFrageFenster.tsx) über der
    // Seite – die Knöpfe darunter per Ereignis auslösen (Klicks mit der Maus träfen das Fenster)
    sql(`update "user" set mind14 = null where id = '${A}'`);
    await s.goto(B + '/uebungen/fehlerheft');
    await s.locator('[data-test="alter-frage"]').waitFor({ timeout: 10000 });
    await s.locator('[data-test="ft-aehnlich"]').dispatchEvent('click');
    const hinweis = s.locator('[data-test="ft-ki-hinweis"]').first();
    await hinweis.waitFor({ timeout: 10000 });
    pruef((await hinweis.innerText()).includes('ab 14') && (await hinweis.innerText()).includes('Wiederholen'), `Hinweis: „${(await hinweis.innerText()).slice(0, 110)}“`);
    await s.locator('li.fehler-eintrag', { hasText: 'Berechne' }).locator('[data-test="ft-aehnlich-eintrag"]').dispatchEvent('click');
    await s.locator('li.fehler-eintrag', { hasText: 'Berechne' }).locator('[data-test="ft-ki-hinweis"]').waitFor({ timeout: 10000 });
    pruef(true, 'auch je Eintrag: Hinweis statt Set');
    pruef(sql(`select count(*) from uebungsset where user_id = '${A}' and id > ${SET_VORHER}`) === '0', 'kein Set angelegt');
    pruef(!fs.existsSync(MOCK), 'keine KI-Anfrage');
    pruef((await s.locator('[data-test="ft-starten"]').count()) === 1, 'Training starten ist weiter da');

    console.log('6 KI: ähnliche Aufgaben (mind14 = true)');
    sql(`update "user" set mind14 = true where id = '${A}'`);
    await s.reload();
    await s.locator('[data-test="ft-aehnlich"]').click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 15000 });
    const setId = Number(s.url().split('/').pop());
    pruef(await warte(async () => sql(`select status from uebungsset where id = ${setId}`) === 'fertig', 30000), 'Set gebaut');
    pruef(sql(`select fokus from uebungsset where id = ${setId}`) === 'fehlertraining', 'fokus = fehlertraining');
    let mk = null;
    try { mk = JSON.parse(fs.readFileSync(MOCK, 'utf8')).texte; } catch {}
    pruef(mk && mk.includes('<fehlergruppe') && mk.includes('falle="Vorzeichen"') && mk.includes('Meine Antwort: Salzburg') && mk.includes('gleiche Falle'), 'Prompt: Fehler nach Thema und Fehlerart gruppiert, mit eigener Antwort');
    pruef(mk && mk.includes('Was ist 2') && !mk.includes('estar'), 'offene, noch nicht fällige Einträge füllen auf (nur das Fach mit den meisten)');
    pruef(mk && !mk.includes('Ein ___ hat sechs'), 'gelernte Einträge sind nicht dabei');
    await s.reload();
    await s.locator('section.bk-rechnen', { hasText: 'P163 Ähnlich rechnen' }).waitFor({ timeout: 15000 });
    pruef(/P163 Falle/i.test(await s.locator('main').innerText()), 'Set geöffnet: Achtung-Kasten und ähnliche Rechnung');
    await s.waitForTimeout(2500); // „Fertig.“-Sticker ist dann weg
    await bild(s, '4-aehnliche-aufgaben');
    await s.goto(B + '/uebungen/fehlerheft');
    await s.locator('li.fehler-eintrag', { hasText: 'P163 Was ist' }).locator('[data-test="ft-aehnlich-eintrag"]').click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 15000 });
    const setId2 = Number(s.url().split('/').pop());
    const qId = zeile('p163-q', 'id');
    pruef(sql(`select fokus||'|'||anzahl from uebungsset where id = ${setId2}`) === `fehlertraining:${qId}|3`, `je Eintrag: fokus fehlertraining:${qId}, 3 Aufgaben`);
    pruef(await warte(async () => sql(`select status from uebungsset where id = ${setId2}`) === 'fertig', 30000), 'zweites Set gebaut');
    try { mk = JSON.parse(fs.readFileSync(MOCK, 'utf8')).texte; } catch {}
    pruef(mk && mk.includes('Was ist 2') && !mk.includes('Salzburg') && mk.includes('genau 3 Aufgaben'), 'Prompt nur mit diesem einen Fehler');

    console.log('7 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    seiten.push(h);
    sql(`update fehlerheft set faellig_am = null, stufe = 1 where user_id = '${A}' and schluessel = 'p163-q'`);
    await h.goto(B + '/uebungen/fehlerheft');
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await h.locator('[data-test="ft-karte"]').waitFor({ timeout: 10000 });
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: Fehlerheft ohne waagrechtes Scrollen');
    const farben = await h.locator('.ft-zahl').first().evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    pruef(farben[0] !== farben[1], `dunkel: Text ${farben[0]} auf ${farben[1]}`);
    await bild(h, '5-handy-dunkel-fehlerheft');
    await h.goto(B + '/uebungen/fehlerheft/training');
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await h.locator('[data-test="ft-fortschritt"]').waitFor({ timeout: 10000 });
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: Training ohne waagrechtes Scrollen');
    const erste = h.locator('.ft-aufgabe');
    if ((await erste.locator('input.bk-luecke').count()) > 0) {
      await erste.locator('input.bk-luecke').fill('Wien');
      await erste.getByRole('button', { name: 'Prüfen', exact: true }).click();
    } else if ((await erste.locator('.bk-antwort').count()) > 0) {
      await erste.locator('.bk-antwort').first().click();
      const knopf = erste.getByRole('button', { name: /Auswerten|Prüfen/ });
      if (await knopf.count()) await knopf.first().click();
    }
    await h.waitForTimeout(800);
    await bild(h, '6-handy-dunkel-training');
    const kn = await h.locator('.ft-rueck button, .ft-unten button').evaluateAll((bs) => bs.map((x) => x.getBoundingClientRect().height));
    pruef(kn.length > 0 && kn.every((x) => x >= 28), `Handy: Knöpfe groß genug (${kn.map(Math.round).join(', ')} px)`);

    console.log('8 Schalter aus: wie vorher');
    await stufe(admin, 'aus');
    await s.goto(B + '/uebungen/fehlerheft');
    await s.locator('li.fehler-eintrag').first().waitFor({ timeout: 10000 });
    pruef((await s.locator('[data-test="ft-karte"], [data-test="ft-stufe"], [data-test="ft-aehnlich-eintrag"]').count()) === 0, 'aus: keine Karte, keine Stufen, keine KI-Knöpfe');
    pruef((await s.locator('.uebung-leiste').count()) === 1, 'aus: „Alle üben“ wie vorher');
    await s.goto(B + '/uebungen/fehlerheft/training');
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1, 'aus: Training-Seite abgeschaltet');
    await s.goto(B + '/');
    await s.waitForTimeout(500);
    pruef((await s.locator('[data-test="heute-fehler-training"]').count()) === 0, 'aus: keine Zeile auf der Startseite');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    weg();
    try { fs.unlinkSync(MOCK); } catch {}
    sql(`update "user" set mind14 = ${MIND14_VORHER} where id = '${A}'`);
    if (EINW_VORHER) sql(`update ki_einwilligung set version = '${EINW_VORHER}' where user_id = '${A}'`);
    else sql(`delete from ki_einwilligung where user_id = '${A}'`);
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

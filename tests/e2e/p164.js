// Wissenslandkarte (Schalter „wissenslandkarte“) · app/wissenslandkarte/, lib/wissenslandkarte.ts, lib/wissenslandkarte-netz.ts
//   KI-Vorschlag: app/wissenslandkarte/aktionen.ts (Mock: tests/e2e/mock.js, „P164“ → mock-karte.json)
// Vorbereitung per SQL: fünf Test-Themen in Mathematik (p164-…, Lehrerin, Kurs von schueler.a)
// 1 Lehrerin: Karte ohne Voraussetzungen = Raster mit Hinweis, „Voraussetzungen festlegen“, drei Kanten von Hand,
//   Kreis-Versuch abgelehnt (freundlicher Satz, nichts gespeichert), Protokoll-Eintrag
// 2 KI-Vorschlag: gestrichelte Pfeile, Kreis und erfundene id aussortiert, einen einzeln übernehmen (herkunft „ki“),
//   einen verwerfen, Rest „Alle übernehmen“; Kosten in ki_nutzung; Fremdes Thema (ohne Besitzer) nur für den Admin
// 3 Lehrer.b (Themen gehören ihm nicht): kein Bearbeiten-Knopf
// 4 Schüler:in: Farben nach Seitenaufruf, Übung, Fehlerheft, erklaer_versuch (per SQL), oranger Punkt, „Als Nächstes“,
//   Seitenblatt mit Stand, „Das brauchst du vorher“ und Links, kein Bearbeiten-Knopf, Übersicht mit Mini-Fortschritt,
//   Einstiege auf Fachseite und Übungen
// 5 Handy (390 px): Karte von oben nach unten, Blatt von unten, kein waagrechtes Scrollen; dunkel
// 6 Schalter aus: Seiten „abgeschaltet“, keine Einstiege, Aktionen verweigert
// Am Ende: Test-Themen, Kanten, Lerndaten und Schalter wie vorher.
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
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const K = 'wissenslandkarte';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const ERKLAER_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'erklaer_zurueck'), '')`);
const SHOTS = __dirname + '/shots/';
const A = sql(`select id from "user" where username = 'schueler.a'`);
const L = sql(`select id from "user" where username = 'lehrerin'`);
const M = 'mathematik/';
const THEMEN = [
  ['p164-zahlen', 'Zahlenmengen', '2026-09-10', 'Natürliche, ganze, rationale und reelle Zahlen'],
  ['p164-gleichungen', 'Lineare Gleichungen', '2026-09-25', 'Äquivalenzumformungen'],
  ['p164-quadratisch', 'Quadratische Funktionen', '2026-12-01', 'Parabeln, Scheitelpunkt'],
  ['p164-ableitung', 'Differentialrechnung', '2027-01-10', 'Ableitung als Steigung'],
  ['p164-exponential', 'Exponentialfunktionen', '2027-02-01', 'Wachstum und Zerfall'],
];
const ID = (s) => M + s;
const ALLE_IDS = [...THEMEN.map(([s]) => ID(s)), ID('lineare-funktionen'), ID('integralrechnung'), ID('flaechen-unter-kurven')];
const idListe = ALLE_IDS.map((x) => `'${x}'`).join(',');

function aufraeumen() {
  sql(`delete from thema_voraussetzung where thema_id in (${idListe}) or braucht_id in (${idListe})`);
  sql(`delete from seitenaufruf where thema_id like 'mathematik/p164-%'`);
  sql(`delete from erklaer_versuch where thema_id like 'mathematik/%' and user_id = '${A}' and text like 'P164%'`);
  sql(`delete from fehlerheft where schluessel like 'p164%'`);
  sql(`delete from uebungsset where titel like 'P164%'`);
  sql(`delete from kurs_thema where thema_id like 'mathematik/p164-%'`);
  sql(`delete from stoff_seite where thema_id like 'mathematik/p164-%'`);
  sql(`delete from thema_info where thema_id like 'mathematik/p164-%'`);
  sql(`delete from stoff_thema where fach = 'mathematik' and slug like 'p164-%'`);
  sql(`delete from ki_nutzung where zweck = 'wissenslandkarte'`);
}

async function stufe(admin, wert, K = 'wissenslandkarte') {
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

const knoten = (p, slug, art = 'quer') => p.locator(`svg.karte-${art} [data-thema="${ID(slug)}"]`);
const kante = (p, von, braucht, art = 'quer') => p.locator(`svg.karte-${art} [data-kante="${ID(von)}<${ID(braucht)}"]`);
const kanteDb = (von, braucht) => sql(`select coalesce((select herkunft from thema_voraussetzung where thema_id = '${ID(von)}' and braucht_id = '${ID(braucht)}'), '')`);
async function karte(p) {
  await p.goto(B + '/wissenslandkarte/mathematik');
  await p.locator('main.karte-seite').waitFor({ timeout: 15000 });
  await p.waitForTimeout(400);
}
/** Im offenen Seitenblatt eine Voraussetzung hinzufügen, gibt die (neue) Meldung zurück */
async function voraussetzung(p, slug, braucht) {
  const blatt = p.locator('[data-test=seitenblatt]');
  await blatt.waitFor({ timeout: 5000 });
  const m = p.locator('[data-test=karte-meldung]');
  const vorher = (await m.count()) ? await m.getAttribute('data-nr') : '0';
  await blatt.locator('#karte-neu').selectOption(ID(braucht));
  await blatt.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await warte(async () => (await m.count()) === 1 && (await m.getAttribute('data-nr')) !== vorher, 10000);
  await p.waitForTimeout(600);
  return (await m.innerText()).trim();
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  for (const [slug, titel, datum, beschr] of THEMEN) {
    sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', '${slug}', '${titel}', '${datum}', '${beschr}', true, '${L}')`);
    sql(`insert into thema_info (thema_id, besitzer_id) values ('${ID(slug)}', '${L}')`);
    sql(`insert into kurs_thema (kurs_id, thema_id) values (2, '${ID(slug)}')`);
    // ein Thema zählt erst mit einer sichtbaren Seite (lib/inhalte.ts)
    sql(`insert into stoff_seite (thema_id, slug, titel, sichtbar, bloecke, erstellt_von) values ('${ID(slug)}', 'stoff', 'Stoff', true, '[{"id":"p164t","typ":"text","md":"${titel}: Stoff zum Lernen."}]', '${L}')`);
  }
  fs.mkdirSync(SHOTS, { recursive: true });
  try { fs.unlinkSync(__dirname + '/mock-karte.json'); } catch {}
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Lehrerin: Voraussetzungen von Hand, Kreis abgelehnt');
    const l = await login(b, 'lehrerin', 'lehrerin1234', { viewport: { width: 1600, height: 960 } });
    seiten.push(l);
    await karte(l);
    pruef((await l.locator('[data-test=ohne-kanten]').count()) === 1, 'ohne Kanten: Hinweis statt Netz');
    pruef((await l.locator('.karte-raster [data-thema]').count()) >= 7, `Raster mit allen Themen (${await l.locator('.karte-raster [data-thema]').count()})`);
    pruef((await l.locator('.karte-raster [data-thema="mathematik/formelsammlung"]').count()) === 0, 'Nachschlage-Seite (Formelsammlung) nicht auf der Karte');
    await l.getByRole('button', { name: 'Voraussetzungen festlegen' }).click();
    await knoten(l, 'p164-gleichungen').waitFor({ timeout: 5000 });
    pruef(true, '„Voraussetzungen festlegen“ öffnet den Bearbeiten-Modus mit Netz');
    await knoten(l, 'p164-gleichungen').click();
    let m = await voraussetzung(l, 'p164-gleichungen', 'p164-zahlen');
    pruef(m.includes('Gespeichert') && kanteDb('p164-gleichungen', 'p164-zahlen') === 'hand', `Gleichungen braucht Zahlenmengen: „${m}“`);
    pruef(await warte(async () => (await kante(l, 'p164-gleichungen', 'p164-zahlen').count()) === 1, 8000), 'Pfeil ist da');
    await knoten(l, 'lineare-funktionen').click();
    m = await voraussetzung(l, 'lineare-funktionen', 'p164-gleichungen');
    pruef(kanteDb('lineare-funktionen', 'p164-gleichungen') === 'hand', `Lineare Funktionen braucht Gleichungen: „${m}“`);
    await knoten(l, 'p164-quadratisch').click();
    m = await voraussetzung(l, 'p164-quadratisch', 'lineare-funktionen');
    pruef(kanteDb('p164-quadratisch', 'lineare-funktionen') === 'hand', 'Quadratische Funktionen braucht Lineare Funktionen');
    // Schichten: Zahlen links von Gleichungen links von Linear
    const x = async (s) => (await knoten(l, s).boundingBox()).x;
    pruef((await x('p164-zahlen')) < (await x('p164-gleichungen')) && (await x('p164-gleichungen')) < (await x('lineare-funktionen')) && (await x('lineare-funktionen')) < (await x('p164-quadratisch')), 'Schichten von links nach rechts');
    // Kreis: Zahlenmengen soll Quadratische Funktionen brauchen
    await knoten(l, 'p164-zahlen').click();
    m = await voraussetzung(l, 'p164-zahlen', 'p164-quadratisch');
    pruef(/Kreis/.test(m) && (await l.locator('[data-test=karte-meldung].fehler').count()) === 1, `Kreis abgelehnt: „${m}“`);
    pruef(kanteDb('p164-zahlen', 'p164-quadratisch') === '', 'Kreis nicht gespeichert');
    pruef(Number(sql(`select count(*) from protokoll where text like 'Wissenslandkarte: „Lineare Gleichungen“ braucht jetzt „Zahlenmengen“%'`)) === 1, 'Protokoll-Eintrag');
    // Entfernen und wieder setzen
    await knoten(l, 'p164-quadratisch').click();
    await l.locator('[data-test=seitenblatt]').getByRole('button', { name: /Lineare Funktionen.*entfernen/ }).click();
    pruef(await warte(async () => kanteDb('p164-quadratisch', 'lineare-funktionen') === '', 5000), 'Voraussetzung entfernt');
    await l.waitForTimeout(500);
    m = await voraussetzung(l, 'p164-quadratisch', 'lineare-funktionen');
    pruef(kanteDb('p164-quadratisch', 'lineare-funktionen') === 'hand', 'und wieder gesetzt');
    // Flächen unter Kurven hat keinen Besitzer: Lehrerin darf nicht
    await knoten(l, 'flaechen-unter-kurven').click();
    pruef((await l.locator('[data-test=seitenblatt]').innerText()).includes('gehört nicht dir'), 'fremdes Thema: Hinweis statt Auswahl');

    console.log('2 KI-Vorschlag');
    await l.getByRole('button', { name: 'KI-Vorschlag' }).click();
    const zeilen = l.locator('[data-vorschlag-zeile]');
    pruef(await warte(async () => (await zeilen.count()) > 0, 15000), 'Vorschläge kommen');
    let mk = null;
    try { mk = JSON.parse(fs.readFileSync(__dirname + '/mock-karte.json', 'utf8')); } catch {}
    pruef(mk && mk.hatFormat && mk.texte.includes('id="mathematik/p164-ableitung" bearbeiten="ja"') && mk.texte.includes('id="mathematik/flaechen-unter-kurven" bearbeiten="nein"') && mk.texte.includes('p164-gleichungen braucht mathematik/p164-zahlen') && mk.texte.includes('Sicherheit'), 'Prompt: Themen mit Rechten, bestehende Kanten, Datenregel, strukturiert');
    pruef((await zeilen.count()) === 3, `drei gültige Vorschläge (Kreis und erfundene id aussortiert): ${await zeilen.count()}`);
    pruef((await l.locator('svg.karte-quer [data-vorschlag]').count()) === 3, 'gestrichelte Pfeile im Netz');
    pruef(Number(sql(`select count(*) from ki_nutzung where zweck = 'wissenslandkarte' and user_id = '${L}'`)) === 1, 'Kosten in ki_nutzung');
    await l.locator('[data-test=seitenblatt]').getByRole('button', { name: 'Schließen' }).click();
    await l.waitForTimeout(300);
    await l.screenshot({ path: SHOTS + 'p164-3-bearbeiten-ki.png' });
    // einen einzeln übernehmen
    await l.locator('[data-vorschlag-zeile="mathematik/p164-ableitung<mathematik/p164-quadratisch"]').getByRole('button', { name: 'Übernehmen' }).click();
    pruef(await warte(async () => kanteDb('p164-ableitung', 'p164-quadratisch') === 'ki', 8000), 'einzeln übernommen (herkunft „ki“)');
    pruef(await warte(async () => (await zeilen.count()) === 2, 5000), 'Vorschlag verschwindet aus der Liste');
    // einen verwerfen, den Rest alle übernehmen
    await l.locator('[data-vorschlag-zeile="mathematik/p164-exponential<mathematik/lineare-funktionen"]').getByRole('button', { name: 'Verwerfen' }).click();
    await l.getByRole('button', { name: 'Alle übernehmen' }).click();
    pruef(await warte(async () => kanteDb('integralrechnung', 'p164-ableitung') === 'ki', 8000), '„Alle übernehmen“: Integralrechnung braucht Differentialrechnung');
    pruef(kanteDb('p164-exponential', 'lineare-funktionen') === '', 'verworfener Vorschlag nicht gespeichert');
    // Exponential von Hand (für die Karte)
    await l.waitForTimeout(500);
    await knoten(l, 'p164-exponential').click();
    await voraussetzung(l, 'p164-exponential', 'lineare-funktionen');
    // Admin: Fläche unter Kurven braucht Integralrechnung (Thema ohne Besitzer)
    await karte(admin);
    await admin.locator('[data-test=bearbeiten]').click();
    await knoten(admin, 'flaechen-unter-kurven').click();
    await voraussetzung(admin, 'flaechen-unter-kurven', 'integralrechnung');
    pruef(kanteDb('flaechen-unter-kurven', 'integralrechnung') === 'hand', 'Admin darf jedes Thema');

    console.log('3 Lehrer.b: kein Bearbeiten');
    const lb = await login(b, 'lehrer.b', 'lehrer.bpass1');
    seiten.push(lb);
    await karte(lb);
    pruef((await lb.locator('[data-test=bearbeiten]').count()) === 0, 'Lehrer.b (Themen gehören ihm nicht): kein Bearbeiten-Knopf');

    console.log('4 Schüler:in: Farben, Seitenblatt, Als Nächstes');
    // Zahlenmengen: 3× angeschaut + 90 % im Prüfungsmodus → sitzt
    sql(`insert into seitenaufruf (user_id, thema_id) select '${A}', '${ID('p164-zahlen')}' from generate_series(1, 3)`);
    const setId = sql(`insert into uebungsset (user_id, titel, fach, themen, status) values ('${A}', 'P164 Set Zahlen', 'mathematik', '["${ID('p164-zahlen')}"]', 'fertig') returning id`).split('\n')[0];
    sql(`insert into uebungs_versuch (set_id, user_id, modus, richtig, gesamt, note) values (${setId}, '${A}', 'pruefung', 9, 10, 1)`);
    // Gleichungen: 2× angeschaut, gut erklärt, Fehler erledigt → sitzt
    sql(`insert into seitenaufruf (user_id, thema_id) select '${A}', '${ID('p164-gleichungen')}' from generate_series(1, 2)`);
    sql(`insert into erklaer_versuch (user_id, thema_id, fach, text, abdeckung) values ('${A}', '${ID('p164-gleichungen')}', 'mathematik', 'P164 Erklärung', 85)`);
    const blockJ = JSON.stringify({ id: 'p164b', typ: 'lueckentext', titel: '', text: 'P164 [[x]]' });
    sql(`insert into fehlerheft (user_id, schluessel, quelle, thema_id, fach, titel, frage, deine, loesung, block, erledigt) values ('${A}', 'p164-1', 'p164', '${ID('p164-gleichungen')}', 'mathematik', 'P164', 'P164 2x = 4', '1', '2', '${blockJ}', true)`);
    // Quadratisch: offener Fehler → geübt mit orangem Punkt
    sql(`insert into seitenaufruf (user_id, thema_id) values ('${A}', '${ID('p164-quadratisch')}')`);
    sql(`insert into fehlerheft (user_id, schluessel, quelle, thema_id, fach, titel, frage, deine, loesung, block) values ('${A}', 'p164-2', 'p164', '${ID('p164-quadratisch')}', 'mathematik', 'P164', 'P164 Scheitel?', '(1|2)', '(2|1)', '${blockJ}')`);
    // Differentialrechnung: nur angeschaut
    sql(`insert into seitenaufruf (user_id, thema_id) values ('${A}', '${ID('p164-ableitung')}')`);

    await stufe(admin, 'alle', 'erklaer_zurueck');
    const s = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 1600, height: 900 } });
    seiten.push(s);
    await s.goto(B + '/mathematik');
    const einstieg = s.locator('[data-test=einstieg-wissenslandkarte]');
    pruef((await einstieg.count()) === 1, 'Fachseite: Link zur Wissenslandkarte');
    await einstieg.click();
    await s.locator('main.karte-seite').waitFor({ timeout: 15000 });
    await s.waitForTimeout(500);
    const st = async (slug) => knoten(s, slug).getAttribute('data-stufe');
    pruef((await st('p164-zahlen')) === 'sitzt', `Zahlenmengen: sitzt (${await st('p164-zahlen')})`);
    pruef((await st('p164-gleichungen')) === 'sitzt', `Gleichungen: sitzt (erklärt + Fehler erledigt) (${await st('p164-gleichungen')})`);
    pruef((await st('p164-quadratisch')) === 'geuebt', `Quadratisch: geübt (${await st('p164-quadratisch')})`);
    pruef((await knoten(s, 'p164-quadratisch').locator('.karte-fehlerpunkt').count()) === 1, 'Quadratisch: oranger Punkt „Fehler offen“');
    pruef((await st('p164-ableitung')) === 'angeschaut', `Differentialrechnung: angeschaut (${await st('p164-ableitung')})`);
    pruef((await st('p164-exponential')) === 'neu', 'Exponentialfunktionen: neu');
    const farbe = async (slug) => knoten(s, slug).locator('rect').evaluate((e) => getComputedStyle(e).fill);
    pruef((await farbe('p164-zahlen')) !== (await farbe('p164-exponential')), `Farben unterscheiden sich (${await farbe('p164-zahlen')} / ${await farbe('p164-exponential')})`);
    const naechstes = (await s.locator('[data-test=als-naechstes]').innerText()).replace(/\s+/g, ' ');
    pruef(naechstes.includes('Als Nächstes sinnvoll: Lineare Funktionen'), `„${naechstes}“`);
    pruef((await s.locator('[data-test=bearbeiten]').count()) === 0, 'Schüler:in: kein Bearbeiten-Knopf');
    pruef((await s.locator('.karte-legende li').count()) >= 5, 'Legende');
    await s.screenshot({ path: SHOTS + 'p164-1-karte-mathe.png' });
    // Seitenblatt
    await knoten(s, 'p164-quadratisch').click();
    const blatt = s.locator('[data-test=seitenblatt]');
    await blatt.waitFor({ timeout: 5000 });
    const bt = (await blatt.innerText()).replace(/\s+/g, ' ');
    pruef(bt.includes('Dein Stand') && bt.includes('1 Fehler offen') && bt.includes('1× angeschaut'), `Seitenblatt: Stand (${bt.slice(0, 160)})`);
    pruef((await blatt.locator('[data-test=vorher] .karte-zeile').count()) === 1 && bt.includes('Das brauchst du vorher'), 'Voraussetzung: Lineare Funktionen');
    pruef((await blatt.locator('[data-test=vorher]').innerText()).includes('Lineare Funktionen'), 'mit Stand der Voraussetzung');
    pruef(bt.includes('Baut darauf auf') && bt.includes('Differentialrechnung'), '„Baut darauf auf“');
    const hrefs = await blatt.locator('[data-test=blatt-links] a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    pruef(hrefs.includes('/mathematik/p164-quadratisch') && hrefs.includes('/uebungen/neu?fach=mathematik&thema=p164-quadratisch') && hrefs.includes('/uebungen/fehlerheft?fach=mathematik'), `Links: ${hrefs.join(' ')}`);
    pruef(hrefs.some((h) => h === '/uebungen/erklaeren?thema=mathematik%2Fp164-quadratisch'), '„Erklär\'s mir zurück“ (Schalter erklaer_zurueck an)');
    pruef((await kante(s, 'p164-quadratisch', 'lineare-funktionen').getAttribute('class')).includes('hervor'), 'Pfeile des Themas hervorgehoben');
    await s.screenshot({ path: SHOTS + 'p164-2-seitenblatt.png' });
    await s.keyboard.press('Escape');
    pruef(await warte(async () => (await blatt.count()) === 0, 3000), 'Escape schließt das Blatt');
    // ohne Schalter „erklaer_zurueck“: kein Link dorthin
    await stufe(admin, 'aus', 'erklaer_zurueck');
    await karte(s);
    await knoten(s, 'p164-quadratisch').click();
    await blatt.waitFor({ timeout: 5000 });
    pruef((await blatt.locator('a[href^="/uebungen/erklaeren"]').count()) === 0, 'erklaer_zurueck aus: kein „Erklär\'s mir zurück“');
    await s.keyboard.press('Escape');
    // Voraussetzung im Blatt antippen öffnet dieses Thema
    await knoten(s, 'p164-ableitung').click();
    await blatt.locator('.karte-zeile-knopf').first().click();
    pruef((await blatt.locator('h2').innerText()).includes('Quadratische'), 'Voraussetzung antippen öffnet ihr Blatt');
    // Übersicht und Übungen
    await s.goto(B + '/wissenslandkarte');
    const fk = s.locator('.fach-karte[data-fach="mathematik"]');
    pruef((await fk.locator('.karte-mini i').count()) >= 3 && /2 von \d+ Themen sitzen/.test(await fk.innerText()), `Übersicht: Mini-Fortschritt (${(await fk.innerText()).replace(/\s+/g, ' ')})`);
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test=einstieg-wissenslandkarte]').count()) === 0, 'Übungen: keine Kachel mehr (Welle 1, 20.12.)');

    console.log('5 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
    seiten.push(h);
    await karte(h);
    pruef(await knoten(h, 'p164-zahlen', 'hoch').isVisible() && !(await h.locator('svg.karte-quer').isVisible()), 'Handy: Karte von oben nach unten');
    const y = async (sl) => (await knoten(h, sl, 'hoch').boundingBox()).y;
    pruef((await y('p164-zahlen')) < (await y('p164-gleichungen')) && (await y('p164-gleichungen')) < (await y('lineare-funktionen')), 'Handy: Schichten oben → unten');
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: kein waagrechtes Scrollen');
    await h.screenshot({ path: SHOTS + 'p164-4-handy.png', fullPage: false });
    await knoten(h, 'lineare-funktionen', 'hoch').click();
    const hb = h.locator('[data-test=seitenblatt]');
    await hb.waitFor({ timeout: 5000 });
    const box = await hb.boundingBox();
    pruef(box && box.x >= 0 && box.x + box.width <= 391 && box.y + box.height <= 845, `Handy: Blatt von unten im Bild (${box ? Math.round(box.y) : '?'})`);
    await h.screenshot({ path: SHOTS + 'p164-4b-handy-blatt.png' });
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark', viewport: { width: 1600, height: 900 } });
    seiten.push(d);
    await karte(d);
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await d.waitForTimeout(300);
    const tf = await knoten(d, 'p164-zahlen').locator('text').evaluate((e) => getComputedStyle(e).fill);
    const rf = await knoten(d, 'p164-zahlen').locator('rect').evaluate((e) => getComputedStyle(e).fill);
    pruef(tf !== rf, `dunkel: Titel ${tf} auf ${rf}`);
    await knoten(d, 'p164-gleichungen').click();
    await d.waitForTimeout(300);
    await d.screenshot({ path: SHOTS + 'p164-5-dunkel.png' });

    console.log('6 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + '/wissenslandkarte/mathematik');
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1 && (await s.locator('svg.karte-quer').count()) === 0, 'Seite: gerade abgeschaltet');
    await s.goto(B + '/mathematik');
    pruef((await s.locator('[data-test=einstieg-wissenslandkarte]').count()) === 0, 'Fachseite: kein Link');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test=einstieg-wissenslandkarte]').count()) === 0, 'Übungen: keine Kachel');
    await l.goto(B + '/wissenslandkarte');
    pruef((await l.locator('[data-abgeschaltet]').count()) === 1, 'Lehrerin: Übersicht abgeschaltet');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    aufraeumen();
    try { fs.unlinkSync(__dirname + '/mock-karte.json'); } catch {}
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    if (ERKLAER_VORHER) sql(`update funktion_schalter set stufe = '${ERKLAER_VORHER}' where schluessel = 'erklaer_zurueck'`);
    else sql(`delete from funktion_schalter where schluessel = 'erklaer_zurueck'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

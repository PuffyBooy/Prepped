// p186 · Ausbau interaktiv, Teil „lehrer“: Klassen-Puls (klassen_puls), Lehrer-Ansicht lebt (lehrer_live),
//   Hinweis auf Stolperstellen (stolperstellen) – lib/klassen-puls.ts, lib/lehrer-live.ts, lib/stolperstellen.ts,
//   lib/aufgaben-antworten.ts, components/lehrer/*, GET /api/unterricht/live, app/unterricht/stolper-aktionen.ts
// Testdaten per SQL: Klasse „P186 8x“ mit schueler.a und 6 Test-Schüler:innen, Kurs „P186 Mathe“ (lehrerin) mit dem Thema
//   mathematik/integralrechnung, auf der Lernseite „lineare-funktionen“ ein Rechnen-Baustein; Antworten der 6 (5 falsch,
//   meistens Vorzeichen) und heutige Seitenaufrufe von 4 davon.
// 1 /unterricht (lehrerin): EIN Hinweis auf die Stolperstelle (83 % falsch, meistens Vorzeichen), wegklickbar;
//   Kurs-Kachel „4 arbeiten gerade an …“; Screenshots hell
// 2 Kurs: Abschnitt „Stolperstellen“ (ohne Namen), „Kurz erklären lassen“ (KI-Mock) → Erklärung, „In Mitteilung
//   übernehmen“ füllt das Mitteilungsfeld; Kosten in ki_nutzung; Live-Zähler im Kopf; Screenshot
// 3 Live ohne Neuladen: neue Einreichung erscheint auf /unterricht/einreichungen hervorgehoben, Zähler tickt auf 5;
//   API: nur Lehrkräfte (Schüler:in 403)
// 4 Schüler:in: „Heute“ und Gruppenansicht zeigen den Klassen-Puls (nur Zahl); Aufgabe falsch beantwortet → eine Zeile in
//   aufgabe_antwort (falsch, Vorzeichen), nochmal richtig → Versuch 2, erster Versuch bleibt; unter 14 sieht den Puls auch;
//   Konto: Puls aus → weg und nicht mehr mitgezählt
// 5 Dunkel und Handy (390 px): kein waagrechtes Scrollen; Screenshots
// 6 Schalter aus: kein Hinweis, kein Zähler, keine Stolperstellen, kein Puls, API 403, nichts wird gesammelt
// Am Ende: alles weg, Schalter und Konten wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P186_BILDER || path.join(__dirname, 'shots');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
/** insert … returning id: psql schreibt danach noch „INSERT 0 1“ */
const sqlId = (q) => sql(q).split('\n')[0];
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
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };

const KEYS = ['klassen_puls', 'lehrer_live', 'stolperstellen'];
const VORHER = Object.fromEntries(KEYS.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const L = sql(`select id from "user" where username = 'lehrerin'`);
const A = sql(`select id from "user" where username = 'schueler.a'`);
const KONTO_VORHER = sql(`select tester::text || '|' || coalesce(mind14::text, 'null') || '|' || klassen_puls_aus::text from "user" where id = '${A}'`);
const L_TESTER = sql(`select tester::text from "user" where id = '${L}'`);
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
const QUELLE = `seite:${SID}`;
const FAKE = [1, 2, 3, 4, 5, 6].map((i) => `p186-s${i}`);
fs.mkdirSync(SHOTS, { recursive: true });

const BLOCK = JSON.stringify([
  { id: 'p186-r', typ: 'rechnen', titel: 'P186 Klammern', aufgaben: [{ frage: 'P186 Berechne 5 − (3 − 8).', variablen: [], ergebnis: '5-(3-8)', einheit: '', stellen: 0, loesung: 'P186 Minus vor der Klammer dreht die Vorzeichen um.', tipps: [] }] },
]).replace(/'/g, "''");

function aufraeumen() {
  sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p186%'), '[]'::jsonb) where ${SEITE_SQL}`);
  sql(`delete from aufgabe_antwort where quelle = '${QUELLE}' and block_id like 'p186%'`);
  sql(`delete from aufgabe_antwort where user_id in (${FAKE.map((f) => `'${f}'`).join(',')})`);
  sql(`delete from mitschrift where dateiname like 'P186%'`);
  sql(`delete from kurs where name = 'P186 Mathe'`);
  sql(`delete from klasse where code = 'P186CODE'`);
  sql(`delete from seitenaufruf where user_id in (${FAKE.map((f) => `'${f}'`).join(',')})`);
  sql(`delete from "user" where id in (${FAKE.map((f) => `'${f}'`).join(',')})`);
  sql(`delete from ki_nutzung where zweck = 'stolperstelle' and user_id = '${L}'`);
}

function anlegen() {
  for (const k of KEYS) sql(`insert into funktion_schalter (schluessel, stufe) values ('${k}', 'tester') on conflict (schluessel) do update set stufe = 'tester'`);
  sql(`update "user" set tester = true, klassen_puls_aus = false where id in ('${L}', '${A}')`);
  sql(`update stoff_seite set bloecke = bloecke || '${BLOCK}'::jsonb where ${SEITE_SQL}`);
  for (const f of FAKE) sql(`insert into "user" (id, name, email, email_verified, created_at, updated_at, username, role, vorname, nachname) values ('${f}', '${f}', '${f}@p186.test', true, now(), now(), '${f}', 'mitglied', 'P186', '${f}')`);
  // Spuren von schueler.a aus Tests, die gerade vorher liefen (z. B. Lernseiten-Aufrufe), zählten sonst als „arbeitet gerade“
  sql(`delete from seitenaufruf where user_id = '${A}' and erstellt_am > now() - interval '1 day'`);
  sql(`delete from aufgabe_antwort where user_id = '${A}'`);
  const kl = sqlId(`insert into klasse (name, schuljahr, code, art) values ('P186 8x', '2026/27', 'P186CODE', 'klasse') returning id`);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values ${[A, ...FAKE].map((u) => `(${kl}, '${u}', 'schueler')`).join(',')}`);
  const k = sqlId(`insert into kurs (fach, name, erstellt_von) values ('mathematik', 'P186 Mathe', '${L}') returning id`);
  sql(`insert into kurs_lehrkraft (kurs_id, user_id) values (${k}, '${L}')`);
  sql(`insert into kurs_klasse (kurs_id, klasse_id) values (${k}, ${kl})`);
  sql(`insert into kurs_thema (kurs_id, thema_id) values (${k}, 'mathematik/integralrechnung')`);
  // Antworten der 6: 5 falsch (4× Vorzeichen, 1× ohne Art), 1 richtig → 83 %
  //   (vor 2 Tagen – sonst zählten alle 6 als „arbeiten gerade“ und beim Klassen-Puls als „heute geübt“)
  const zeilen = FAKE.map((f, i) => `('${f}', '${QUELLE}', 'p186-r', 0, 'mathematik/integralrechnung', 'mathematik', ${i === 5}, ${i < 4 ? "'vorzeichen'" : 'null'}, now() - interval '2 days', now() - interval '2 days')`);
  sql(`insert into aufgabe_antwort (user_id, quelle, block_id, nr, thema_id, fach, richtig, fehlerart, erstellt_am, zuletzt_am) values ${zeilen.join(',')}`);
  // heute (gerade eben) Lernseite geöffnet: 4 der 6
  sql(`insert into seitenaufruf (user_id, thema_id) values ${FAKE.slice(0, 4).map((f) => `('${f}', 'mathematik/integralrechnung/lineare-funktionen')`).join(',')}`);
  return { kl, k };
}

/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, K, wert) {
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
/** Seite fertig geladen und React aktiv (sonst geht eine Eingabe vor dem Hydrieren verloren) */
const bereit = async (p) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(400); };
const breite = (p) => p.evaluate(() => document.documentElement.scrollWidth);
const zaehler = (p, k) => p.locator(`[data-kurs-live="${k}"]`).first();

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const { kl, k } = anlegen();
  if (process.env.P186_NUR_ANLEGEN) { console.log('angelegt', kl, k); process.exit(0); }
  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 /unterricht: Stolperstellen-Hinweis und „arbeiten gerade“');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    await l.goto(B + '/unterricht');
    const hinweis = l.locator('[data-test="stolper-hinweis"]');
    await hinweis.waitFor({ timeout: 10000 });
    const ht = await hinweis.innerText();
    pruef(/P186 Mathe: Aufgabe \d+ auf „.+“ haben 83 % falsch, meistens Vorzeichen\./.test(ht), `Hinweis: ${ht.replace(/\s+/g, ' ').slice(0, 140)}`);
    pruef(!/p186-s|P186 p186/.test(ht), 'Hinweis ohne Namen');
    pruef((await l.locator('[data-test="stolper-hinweis"]').count()) === 1, 'genau ein Hinweis auf der Seite');
    const z = zaehler(l, k);
    pruef(await warte(async () => (await z.getAttribute('data-aktiv')) === '4'), `Kurs-Kachel: 4 aktiv (${await z.getAttribute('data-aktiv')})`);
    const zt = (await z.innerText()).replace(/\s+/g, ' ').trim();
    pruef(/^4 arbeiten gerade an Integralrechnung/.test(zt), `Zähler: ${zt}`);
    await l.screenshot({ path: path.join(SHOTS, '01-unterricht-stolperstelle-live-hell.png') });
    await hinweis.getByRole('button', { name: 'Hinweis ausblenden' }).click();
    pruef(await warte(async () => (await l.locator('[data-test="stolper-hinweis"]').count()) === 0, 3000), 'Hinweis wegklickbar');
    await l.reload();
    await l.waitForTimeout(500);
    pruef((await l.locator('[data-test="stolper-hinweis"]').count()) === 0, 'bleibt nach dem Neuladen weg');

    console.log('2 Kurs: Stolperstellen, „Kurz erklären lassen“, Mitteilung');
    await l.goto(B + `/unterricht/kurs/${k}`);
    const ab = l.locator('#stolperstellen');
    await ab.waitFor({ timeout: 10000 });
    const at = await ab.innerText();
    pruef(/Aufgabe \d+ auf „.+“ haben 83 % falsch \(5 von 6\), meistens Vorzeichen\./.test(at), 'Kurs: Satz mit 83 % (5 von 6), meistens Vorzeichen');
    pruef(at.includes('P186 Berechne 5 − (3 − 8)'), 'Kurs: Aufgabe als Vorschau');
    pruef(!at.includes('p186-s'), 'Kurs: keine Namen');
    pruef((await l.locator(`header [data-kurs-live="${k}"]`).count()) === 1, 'Kurs-Kopf: Live-Zähler');
    try { fs.unlinkSync(path.join(__dirname, 'mock-stolper.json')); } catch {}
    await ab.getByRole('button', { name: 'Kurz erklären lassen' }).click();
    const erkl = ab.locator('[data-test="stolper-erklaerung"]');
    await erkl.waitFor({ timeout: 20000 });
    pruef((await erkl.innerText()).includes('P186 Viele haben beim Minus'), 'Erklärung der KI erscheint');
    const prompt = JSON.parse(fs.readFileSync(path.join(__dirname, 'mock-stolper.json'), 'utf8')).texte;
    pruef(prompt.includes('P186 Berechne 5') && prompt.includes('Häufigster Fehler (aus den Antworten erkannt): Vorzeichen') && !prompt.includes('p186-s'), 'KI bekommt Aufgabe und Fehlerart, keine Namen');
    pruef(sql(`select count(*) from ki_nutzung where zweck = 'stolperstelle' and user_id = '${L}'`) === '1', 'Kosten in ki_nutzung (zweck stolperstelle)');
    await ab.getByRole('button', { name: 'In Mitteilung übernehmen' }).click();
    const feld = l.locator('#mitteilungen textarea[name=text]');
    pruef((await feld.inputValue()).startsWith('P186 Viele haben beim Minus'), 'Mitteilungsfeld vorbefüllt (noch nicht geschickt)');
    pruef(sql(`select count(*) from kurs_mitteilung where kurs_id = ${k}`) === '0', 'nichts automatisch verschickt');
    await l.evaluate(() => window.scrollTo(0, 0));
    await ab.screenshot({ path: path.join(SHOTS, '02-kurs-stolperstellen-erklaerung-hell.png') });

    console.log('3 Live ohne Neuladen: Einreichung, Zähler');
    const e = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(e);
    await e.goto(B + '/unterricht/einreichungen');
    await l.goto(B + '/unterricht');
    await zaehler(l, k).waitFor({ state: 'attached', timeout: 10000 });
    await e.evaluate(() => { window.__p186 = 'gleiche Seite'; });
    await l.evaluate(() => { window.__p186 = 'gleiche Seite'; });
    const mid = sqlId(`insert into mitschrift (user_id, fach, dateiname, datei, groesse, typ, kurs_id, notiz) values ('${A}', 'mathematik', 'P186 Hausübung.pdf', 'p186-${Date.now()}.pdf', 1234, 'application/pdf', ${k}, 'P186 neu') returning id`);
    sql(`insert into seitenaufruf (user_id, thema_id) values ('${FAKE[4]}', 'mathematik/integralrechnung/lineare-funktionen')`);
    const neuDa = await warte(async () => (await e.locator(`[data-einreichung="${mid}"]`).count()) === 1, 40000);
    pruef(neuDa, 'neue Einreichung erscheint ohne Neuladen');
    pruef(await warte(async () => (await e.locator(`[data-einreichung="${mid}"].live-neu`).count()) === 1, 5000), 'und ist kurz hervorgehoben');
    pruef((await e.evaluate(() => window.__p186)) === 'gleiche Seite', 'Einreichungen: die Seite wurde nicht neu geladen');
    if (neuDa) await e.screenshot({ path: path.join(SHOTS, '03-einreichung-erscheint-live-hell.png') });
    pruef(await warte(async () => (await zaehler(l, k).getAttribute('data-aktiv')) === '5', 40000), `Zähler tickt auf 5 (${await zaehler(l, k).getAttribute('data-aktiv')})`);
    pruef((await l.evaluate(() => window.__p186)) === 'gleiche Seite', '/unterricht: nicht neu geladen');
    const api = await l.request.get(B + '/api/unterricht/live');
    const aj = await api.json();
    pruef(api.status() === 200 && aj.kurse[k].aktiv === 5 && aj.offen >= 1 && !JSON.stringify(aj).includes('p186-s'), 'API: Zahlen ohne Namen');

    console.log('4 Schüler:in: Klassen-Puls, Antworten merken, Konto');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    const sApi = await s.request.get(B + '/api/unterricht/live');
    pruef(sApi.status() === 403, `API für Schüler:in gesperrt (${sApi.status()})`);
    await s.goto(B + '/');
    const puls = s.locator('[data-test="klassen-puls"]');
    await puls.waitFor({ timeout: 10000 });
    const pt = (await puls.innerText()).trim();
    pruef(/^5 aus deiner Klasse haben heute schon für Mathematik geübt\./.test(pt), `Heute: ${pt.split('\n')[0]}`);
    await s.screenshot({ path: path.join(SHOTS, '04-heute-klassen-puls-hell.png') });
    await s.goto(B + `/gruppen/${kl}`);
    await s.locator('[data-test="klassen-puls"]').waitFor({ timeout: 10000 });
    pruef(/aus deiner Klasse haben heute schon für Mathematik geübt/.test(await s.locator('[data-test="klassen-puls"]').innerText()), 'Klassenansicht: Puls');
    // Aufgabe auf der Lernseite: erst falsch (Vorzeichen), dann richtig
    await s.goto(B + '/mathematik/integralrechnung/lineare-funktionen');
    const r = s.locator('section.bk-rechnen', { hasText: 'P186 Berechne' });
    await r.waitFor({ timeout: 15000 });
    await bereit(s);
    await r.locator('input.bk-zahl').first().fill('-10');
    await r.getByRole('button', { name: 'Prüfen', exact: true }).click();
    const zeile = () => sql(`select richtig::text || '|' || coalesce(fehlerart, '-') || '|' || versuche from aufgabe_antwort where user_id = '${A}' and quelle = '${QUELLE}' and block_id = 'p186-r'`);
    pruef(await warte(async () => zeile() === 'false|vorzeichen|1', 8000), `falsch gemerkt: ${zeile()}`);
    pruef(sql(`select count(*) from information_schema.columns where table_name = 'aufgabe_antwort' and column_name in ('deine', 'antwort', 'text')`) === '0', 'kein Antworttext gespeichert');
    await s.reload();
    const r2 = s.locator('section.bk-rechnen', { hasText: 'P186 Berechne' });
    await r2.waitFor({ timeout: 15000 });
    await bereit(s);
    await r2.locator('input.bk-zahl').first().fill('10');
    await r2.getByRole('button', { name: 'Prüfen', exact: true }).click();
    pruef(await warte(async () => zeile() === 'false|vorzeichen|2', 8000), `nochmal richtig: erster Versuch bleibt, Versuch 2 (${zeile()})`);
    // unter 14: sieht den Puls auch (nur eine Zahl)
    sql(`update "user" set mind14 = false where id = '${A}'`);
    await s.goto(B + '/');
    pruef(await warte(async () => (await s.locator('[data-test="klassen-puls"]').count()) === 1, 5000), 'unter 14: Puls sichtbar');
    sql(`update "user" set mind14 = true where id = '${A}'`);
    // Konto: ausschalten → nicht sehen und nicht mitgezählt
    await s.goto(B + '/konto/daten');
    const haken = s.locator('#klassen-puls-haken');
    await haken.waitFor({ timeout: 10000 });
    pruef(await haken.isChecked(), 'Konto: Klassen-Puls an');
    await haken.uncheck();
    pruef(await warte(async () => sql(`select klassen_puls_aus::text from "user" where id = '${A}'`) === 'true', 5000), 'Konto: aus gespeichert');
    await s.goto(B + '/');
    await s.waitForTimeout(500);
    pruef((await s.locator('[data-test="klassen-puls"]').count()) === 0, 'aus: kein Puls auf Heute');
    // ein anderes Mitglied sieht jetzt: 5 (s1–s5) – schueler.a zählt nicht mehr, obwohl sie heute geübt hat
    sql(`update "user" set klassen_puls_aus = true where id in ('${FAKE[0]}')`);
    sql(`update "user" set klassen_puls_aus = false where id = '${A}'`);
    await s.goto(B + '/');
    await s.locator('[data-test="klassen-puls"]').waitFor({ timeout: 10000 });
    pruef(/^5 aus deiner Klasse/.test((await s.locator('[data-test="klassen-puls"]').innerText()).trim()), 'wer ausschaltet, zählt nicht mit (s1 aus, schueler.a wieder an: 5)');
    sql(`update "user" set klassen_puls_aus = false where id in ('${FAKE[0]}')`);

    console.log('5 Dunkel und Handy');
    const d = await login(b, 'lehrerin', 'lehrerin1234', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + `/unterricht/kurs/${k}`);
    await d.locator('#stolperstellen').waitFor({ timeout: 10000 });
    await d.locator('#stolperstellen').screenshot({ path: path.join(SHOTS, '05-kurs-stolperstellen-dunkel.png') });
    const h = await login(b, 'lehrerin', 'lehrerin1234', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    seiten.push(h);
    await h.evaluate(() => localStorage.clear());
    await h.goto(B + '/unterricht');
    await h.locator('[data-test="stolper-hinweis"]').waitFor({ timeout: 10000 });
    pruef((await breite(h)) <= 391, `Handy /unterricht: kein waagrechtes Scrollen (${await breite(h)})`);
    await h.screenshot({ path: path.join(SHOTS, '06-unterricht-handy-dunkel.png') });
    await h.goto(B + `/unterricht/kurs/${k}`);
    await h.locator('#stolperstellen').waitFor({ timeout: 10000 });
    pruef((await breite(h)) <= 391, `Handy Kurs: kein waagrechtes Scrollen (${await breite(h)})`);
    await h.locator('#stolperstellen').screenshot({ path: path.join(SHOTS, '07-kurs-stolperstellen-handy-dunkel.png') });
    const sh = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
    seiten.push(sh);
    await sh.goto(B + '/');
    await sh.locator('[data-test="klassen-puls"]').waitFor({ timeout: 10000 });
    pruef((await breite(sh)) <= 391, `Handy Heute: kein waagrechtes Scrollen (${await breite(sh)})`);
    await sh.screenshot({ path: path.join(SHOTS, '08-heute-klassen-puls-handy-hell.png') });
    const sd = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(sd);
    await sd.goto(B + '/');
    await sd.locator('[data-test="klassen-puls"]').waitFor({ timeout: 10000 });
    await sd.screenshot({ path: path.join(SHOTS, '09-heute-klassen-puls-dunkel.png') });

    console.log('6 Schalter aus');
    const admin = await login(b, 'admin', 'testtest1234');
    for (const K of KEYS) await stufe(admin, K, 'aus');
    await h.goto(B + '/unterricht');
    await h.waitForTimeout(500);
    pruef((await h.locator('[data-test="stolper-hinweis"]').count()) === 0 && (await h.locator('[data-kurs-live]').count()) === 0, 'aus: /unterricht ohne Hinweis und Zähler');
    await h.goto(B + `/unterricht/kurs/${k}`);
    pruef((await h.locator('#stolperstellen').count()) === 0 && (await h.locator('[data-kurs-live]').count()) === 0, 'aus: Kurs ohne Stolperstellen und Zähler');
    await h.goto(B + '/unterricht/einreichungen');
    pruef((await h.locator(`[data-einreichung="${mid}"]`).count()) === 1, 'aus: Einreichungen wie vorher');
    pruef((await h.request.get(B + '/api/unterricht/live')).status() === 403, 'aus: API 403');
    await s.goto(B + '/');
    await s.waitForTimeout(500);
    pruef((await s.locator('[data-test="klassen-puls"]').count()) === 0, 'aus: kein Puls auf Heute');
    await s.goto(B + '/konto/daten');
    pruef((await s.locator('#klassen-puls-haken').count()) === 0, 'aus: keine Einstellung im Konto');
    await s.goto(B + '/mathematik/integralrechnung/lineare-funktionen');
    const r3 = s.locator('section.bk-rechnen', { hasText: 'P186 Berechne' });
    await r3.waitFor({ timeout: 15000 });
    await bereit(s);
    await r3.locator('input.bk-zahl').first().fill('10');
    await r3.getByRole('button', { name: 'Prüfen', exact: true }).click();
    await s.waitForTimeout(2500);
    pruef(zeile() === 'false|vorzeichen|2', `aus: nichts gesammelt (${zeile()})`);

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
    const letzte = seiten[seiten.length - 1];
    if (letzte) console.log('Seite', letzte.url(), '\n', (await letzte.locator('main').innerText().catch(() => '')).slice(0, 1500));
  } finally {
    aufraeumen();
    for (const K of KEYS) {
      if (VORHER[K]) sql(`update funktion_schalter set stufe = '${VORHER[K]}' where schluessel = '${K}'`);
      else sql(`delete from funktion_schalter where schluessel = '${K}'`);
    }
    const [t, m, aus] = KONTO_VORHER.split('|');
    sql(`update "user" set tester = ${t}, mind14 = ${m}, klassen_puls_aus = ${aus} where id = '${A}'`);
    sql(`update "user" set tester = ${L_TESTER} where id = '${L}'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

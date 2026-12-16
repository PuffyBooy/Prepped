// p190 – Mitmach-Tutorial „Deine erste Seite“ (Schalter „erste_seite“; lib/erste-seite.ts, app/erste-seite/…,
//   components/ErsteSeiteStart.tsx, app/Heute.tsx). Gebaut wird mit dem Mock (tests/e2e/mock.js): Selbst bauen bzw. Stoff
//   hochladen mit festem Fach → Plan „Integralrechnung“ + „Flächen unter Kurven“, Seiten aus standardSeite() – wie p143.
// 1 Schalter auf „alle“; schueler.a frisch (tour_gesehen_am = null, keine „erste-seite…“-Einträge, mind14, KI-Einwilligung)
//   → Heute zeigt das Start-Fenster [data-test=es-start] statt der Tour (.tour-karte)
// 2 „Später“: Fenster weg, tour_gesehen_am gesetzt, hinweise_gesehen „erste-seite-spaeter“; nach dem Neuladen die Karte
//   „Weitermachen“ [data-test=es-karte] → /erste-seite
// 3 Assistent (Schüler:in): Fach → Stoff (Recht, Text einfügen) → Wofür (Schularbeit in ~3 Wochen) → Bauen: Tipps während
//   des Bauens, ein Punkt der Leiste leuchtet (.ers-leuchtet); fertig: stoff_bau ohne Fehler, eigene Prüfung (nur_fuer);
//   ein Hauptknopf „Lernseite öffnen“ (echte Seite oder Vorschau) lädt, „Zur Startseite“/„Noch eine Seite bauen“ nur leise
//   (PA-004); „Zur Startseite“ → /, hinweise_gesehen „erste-seite-fertig“, keine Karte mehr
// 4 Frisch zurückgesetzt: „Nur kurz umschauen“ startet die bisherige Tour (.tour-karte)
// 5 Handy-Breite (390 px): Start-Fenster ohne waagrechtes Scrollen; Assistent im dunklen Modus
// 6 Schalter „aus“: neue Person bekommt die Tour wie bisher, kein Start-Fenster, /erste-seite → 404
// 7 Lehrkraft (lehrerin, Kurs Mathematik mit der 9a): Start-Fenster → „Ja, erste Seite bauen“ → Mathematik + Kurs →
//   Text → Bauen → fertig → „Für … freigeben“ → „Freigegeben“
// Keine Fehler im Browser. Screenshots nach tests/e2e/shots/p190-*.png. Am Ende: Stapel, Themen, Material, Prüfungen weg;
// Schalter, tour_gesehen_am, hinweise_gesehen, mind14 und KI-Einwilligung wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const q = (s) => String(s).replace(/'/g, "''");
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
/** Login – das Passwort-Feld kann (je nach Login-Seite) gleich da sein oder erst nach „Mit Passwort“ */
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login');
  await p.fill('#benutzername', n);
  // Passwort-Feld schon da (neuer Login, PR #155): ausfüllen und absenden; sonst erst „Mit Passwort“ wählen
  const feld = p.locator('#passwort');
  if (!((await feld.count()) && (await feld.isVisible()))) await p.click('#mit-passwort');
  await p.fill('#passwort', pw);
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const da = async (p, sel) => (await p.locator(sel).count()) > 0 && (await p.locator(sel).first().isVisible());
const status = async (p, url) => (await p.goto(B + url)).status();
const SHOTS = __dirname + '/shots';
const shot = async (p, name, voll = false) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/p190-${name}.png`, fullPage: voll }); };
const heutePlus = (tage) => new Date(Date.now() + tage * 86_400_000).toISOString().slice(0, 10);

const K = 'erste_seite';
const schalterVorher = (k) => sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`);
const STUFE_VORHER = schalterVorher(K);
const SB_VORHER = schalterVorher('selbst_bauen');
const A = sql(`select id from "user" where username = 'schueler.a'`);
const L = sql(`select id from "user" where username = 'lehrerin'`);
const START = Number(sql(`select coalesce(max(id), 0) from stoff_bau`));
/** Themen, die es vor dem Test schon gab – die löscht das Aufräumen nie */
// Themen, die es vorher schon gab – auch Themen aus dem Inhalte-Ordner (ohne Zeile in stoff_thema, z. B. mathematik/integralrechnung
// mit der Seite „lineare-funktionen“, die p220/p221 brauchen): deren Seiten bleiben, nur neu gebaute Seiten kommen weg.
const THEMEN_VORHER = new Set(sql(`select fach || '/' || slug from stoff_thema union select thema_id from stoff_seite union select thema_id from thema_info`).split('\n').filter(Boolean));
const SEITE_START = Number(sql(`select coalesce(max(id), 0) from stoff_seite`));
/** Stand der beiden Personen vor dem Test (tour_gesehen_am, hinweise_gesehen, mind14) */
const VORHER = Object.fromEntries([A, L].map((id) => [id, {
  tour: sql(`select coalesce(tour_gesehen_am::text, '') from "user" where id = '${id}'`),
  hinweise: sql(`select coalesce(hinweise_gesehen::text, '[]') from "user" where id = '${id}'`),
  mind14: sql(`select coalesce(mind14::text, 'null') from "user" where id = '${id}'`),
}]));
const EINWILLIGUNG_VORHER = sql(`select version from ki_einwilligung where user_id = '${A}'`);
const TEXT = 'P190 Lineare Funktionen: Eine lineare Funktion hat die Form f(x) = k·x + d. k ist die Steigung, d der Abschnitt auf der y-Achse. Aus zwei Punkten berechnet man k = (y2 − y1) / (x2 − x1).';

const hinweis = (id, h) => sql(`select hinweise_gesehen ? '${h}' from "user" where id = '${id}'`) === 't';
const letzterBau = (id) => Number(sql(`select coalesce(max(id), 0) from stoff_bau where user_id = '${id}' and id > ${START}`));
const bauStatus = (id) => sql(`select coalesce((select status from stoff_bau where id = ${id}), '')`);

/** Wie beim ersten Login: Tour offen, kein Tutorial-Stand */
function frisch(id) {
  sql(`update "user" set tour_gesehen_am = null,
    hinweise_gesehen = coalesce((select jsonb_agg(x) from jsonb_array_elements_text(hinweise_gesehen) as x where x not like 'erste-seite%'), '[]'::jsonb)
    where id = '${id}'; delete from rate_limit; delete from login_fehlversuch`);
}

/** Alles weg, was das Tutorial für diese Person gebaut hat (wie p143) */
function aufraeumen(id) {
  const alleThemen = sql(`select string_agg(distinct t->>'themaId', ',') from stoff_bau, jsonb_array_elements(coalesce(plan->'themen','[]'::jsonb)) t where user_id = '${id}' and id > ${START}`)
    .split(',').filter(Boolean);
  // in Themen, die es schon gab, nur die neu gebauten Seiten löschen
  const alt = alleThemen.filter((t) => THEMEN_VORHER.has(t)).map((t) => `'${q(t)}'`).join(',');
  if (alt) sql(`delete from stoff_seite where id > ${SEITE_START} and thema_id in (${alt})`);
  const themen = alleThemen.filter((t) => !THEMEN_VORHER.has(t));
  const liste = themen.map((t) => `'${q(t)}'`).join(',');
  const material = sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(coalesce(material_ids, '[]'::jsonb)) x where user_id = '${id}' and id > ${START}`).split(',').filter(Boolean);
  const pruefungen = sql(`select string_agg(pruefung_id::text, ',') from stoff_bau where user_id = '${id}' and id > ${START} and pruefung_id is not null`).split(',').filter(Boolean);
  if (liste) {
    sql(`delete from ki_auftrag where thema_id in (${liste});
      delete from stoff_seite where thema_id in (${liste});
      delete from kurs_thema where thema_id in (${liste});
      delete from thema_info where thema_id in (${liste})`);
    for (const t of themen) { const [f, s] = t.split('/'); sql(`delete from stoff_thema where fach = '${q(f)}' and slug = '${q(s)}'`); }
  }
  sql(`delete from meldung where stoff_bau_id in (select id from stoff_bau where user_id = '${id}' and id > ${START});
    delete from stoff_bau where user_id = '${id}' and id > ${START};
    delete from rate_limit`);
  if (pruefungen.length) try { sql(`delete from pruefung where id in (${pruefungen.join(',')}) and nur_fuer = '${id}'`); } catch (e) { console.log('  (Prüfung nicht gelöscht:', String(e.message).split('\n')[0], ')'); }
  if (material.length) try { sql(`delete from material where id in (${material.join(',')})`); } catch (e) { console.log('  (Material nicht gelöscht:', String(e.message).split('\n')[0], ')'); }
}

/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server, wie p165) */
async function stufe(admin, k, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p110)
  for (const aktion of ['wieder', 'test']) {
    const z = admin.locator(`#schalter-fertig tr[data-schalter="${k}"] [data-aktion="${aktion}"]`);
    if (!(await z.count())) continue;
    await z.locator('button').first().click();
    await z.locator('button[data-bestaetigen]').click();
    await z.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator(`select[name="stufe-${k}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${k}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${k}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${k}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

/** Nach „Jetzt bauen“: zuerst „baut“ (oder schon fertig), dann fertig */
async function bauAbwarten(p, wer) {
  let erst = '';
  await warte(async () => {
    for (const x of ['es-bau', 'es-fertig', 'es-fehler', 'es-meldung', 'es-gesperrt']) if (await da(p, `[data-test="${x}"]`)) { erst = x; return true; }
    return false;
  }, 30000);
  if (erst === 'es-meldung' || erst === 'es-gesperrt' || erst === 'es-fehler') pruef(false, `${wer}: Bauen startet nicht (${erst}: ${await text(p.locator(`[data-test="${erst}"]`))})`);
  return erst;
}

(async () => {
  aufraeumen(A);
  aufraeumen(L);
  sql(`update "user" set mind14 = true where id = '${A}'`);
  sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    // Selbst bauen muss für schueler.a an sein (Vorgabe „fertig“; nur umstellen, wenn es nicht für alle an ist)
    if (SB_VORHER === 'aus' || SB_VORHER === 'tester' || SB_VORHER === 'schule') await stufe(admin, 'selbst_bauen', 'alle');
    await stufe(admin, K, 'alle');

    console.log('1 Erster Login: Start-Fenster statt Tour');
    frisch(A);
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    pruef(await warte(async () => da(s, '[data-test="es-start"]'), 10000), 'Heute zeigt das Start-Fenster „Deine erste Seite“');
    pruef((await s.locator('.tour-karte').count()) === 0, 'keine alte Tour gleichzeitig');
    const start = await text(s.locator('[data-test="es-start"]'));
    pruef(start.includes('Ja, erste Seite bauen') && start.includes('Nur kurz umschauen') && start.includes('Später'), `drei Wege: bauen, umschauen, später („${start.slice(0, 80)}…“)`);
    pruef((await s.evaluate(() => document.activeElement?.getAttribute('data-test'))) === 'es-start-bauen', 'Fokus liegt auf „Ja, erste Seite bauen“');
    await shot(s, 'start');

    console.log('2 Später → Karte „Weitermachen“');
    await s.locator('[data-test="es-start-spaeter"]').click();
    pruef(await warte(async () => !(await da(s, '[data-test="es-start"]')), 5000), 'Start-Fenster ist weg');
    pruef(await warte(async () => sql(`select tour_gesehen_am is not null from "user" where id = '${A}'`) === 't' && hinweis(A, 'erste-seite-spaeter'), 10000), 'tour_gesehen_am gesetzt, hinweise_gesehen „erste-seite-spaeter“');
    await s.reload();
    pruef(await warte(async () => da(s, '[data-test="es-karte"]'), 10000), 'nach dem Neuladen: Karte „Weitermachen“ auf Heute');
    pruef(!(await da(s, '[data-test="es-start"]')) && (await s.locator('.tour-karte').count()) === 0, 'kein Start-Fenster und keine Tour mehr');
    await s.locator('[data-test="es-karte"]').scrollIntoViewIfNeeded();
    await shot(s, 'karte');
    await s.locator('[data-test="es-karte-weiter"]').click();
    await s.waitForURL((u) => u.pathname === '/erste-seite', { timeout: 15000 });
    pruef(true, 'Weitermachen → /erste-seite');

    console.log('3 Assistent: Fach → Stoff → Wofür → Bauen → Fertig');
    await s.locator('[data-test="es-fach"]').waitFor({ timeout: 15000 });
    pruef((await text(s.locator('[data-test="es-fort"]'))).includes('1 von 5'), `Fortschritt „1 von 5“ (${await text(s.locator('[data-test="es-fort"]'))})`);
    pruef(await s.locator('[data-test="es-weiter"]').isDisabled(), 'Weiter erst nach der Wahl eines Fachs');
    pruef((await s.locator('[data-test="es-fach-ki"]').count()) === 1, 'Schüler:in: „Weiß ich nicht – KI erkennt es“ als Wahl (kein Fach nötig)');
    const mathe = s.locator('.ers-chip', { hasText: /^\s*Mathematik\s*$/ });
    const fachChip = (await mathe.count()) ? mathe.first() : s.locator('.ers-chip').first();
    const fachName = await text(fachChip);
    await fachChip.click();
    pruef((await fachChip.getAttribute('aria-pressed')) === 'true', `Fach gewählt (${fachName})`);
    await s.locator('[data-test="es-weiter"]').click();
    await s.locator('[data-test="es-stoff"]').waitFor({ timeout: 10000 });
    const kachel = s.locator('button.ers-kachel', { hasText: 'Text einfügen' });
    pruef(await kachel.isDisabled(), 'ohne „Ich darf …“-Haken geht nichts');
    await s.check('#es-recht');
    await kachel.click();
    await s.locator('#es-text').waitFor({ timeout: 5000 });
    await s.fill('#es-text', 'zu kurz');
    pruef(await s.locator('[data-test="es-weiter"]').isDisabled(), 'zu kurzer Text: Weiter gesperrt');
    await s.fill('#es-text', TEXT);
    pruef(await s.locator('[data-test="es-weiter"]').isEnabled(), 'mit Text (≥ 20 Zeichen): Weiter geht');
    await s.locator('[data-test="es-weiter"]').click();
    await s.locator('[data-test="es-wofuer"]').waitFor({ timeout: 10000 });
    const datum = heutePlus(21);
    await s.locator('.ers-chip', { hasText: /^\s*Schularbeit\s*$/ }).click();
    await s.locator('#es-datum').waitFor({ timeout: 5000 });
    await s.fill('#es-datum', datum);
    if (await da(s, '#es-ki')) await s.check('#es-ki');
    await shot(s, 'wofuer');
    const vorher = letzterBau(A);
    await s.locator('[data-test="es-bauen"]').click();
    pruef(await warte(async () => letzterBau(A) > vorher, 20000), 'Stapel angelegt');
    const BAU = letzterBau(A);
    pruef(await warte(async () => hinweis(A, `erste-seite-bau-${BAU}`), 10000), `hinweise_gesehen „erste-seite-bau-${BAU}“`);
    const erst = await bauAbwarten(s, 'schueler.a');
    if (erst === 'es-bau') {
      pruef(await da(s, '[data-test="es-tipp"]'), 'während des Bauens: Tipp zur App');
      pruef(await warte(async () => (await s.locator('.ers-leuchtet').count()) >= 1, 5000), `ein Punkt der Leiste leuchtet (Ziel „${await s.locator('[data-test="es-tipp"]').getAttribute('data-ziel')}“)`);
      const t1 = await text(s.locator('[data-test="es-tipp"] h2'));
      await s.locator('[data-test="es-tipp"] button').click();
      pruef(await warte(async () => (await text(s.locator('[data-test="es-tipp"] h2'))) !== t1, 3000) || (await da(s, '[data-test="es-fertig"]')), '„Nächster Tipp“ wechselt den Tipp');
      await s.locator('[data-test="es-tipp"] button').click().catch(() => {});
      await s.locator('[data-test="es-tipp"] button').click().catch(() => {});
      await s.evaluate(() => window.scrollTo(0, 0));
      if (await da(s, '[data-test="es-bau"]')) await shot(s, 'bau');
    } else if (erst === 'es-fertig') console.log('  (Stapel war schon fertig, bevor „baut“ zu sehen war – Tipps nicht geprüft)');
    pruef(await warte(async () => da(s, '[data-test="es-fertig"]'), 120000), `fertig gebaut (Status ${bauStatus(BAU)})`);
    pruef(!['fehler', 'verworfen', ''].includes(bauStatus(BAU)), `stoff_bau ohne Fehler (${bauStatus(BAU)})`);
    pruef(sql(`select privat::text || '|' || coalesce(fach, '') from stoff_bau where id = ${BAU}`).startsWith('true|'), 'Stapel „nur für mich“');
    const P = Number(sql(`select coalesce(pruefung_id, 0) from stoff_bau where id = ${BAU}`));
    pruef(sql(`select nur_fuer || '|' || art || '|' || datum from pruefung where id = ${P}`) === `${A}|Schularbeit|${datum}`, `eigene Prüfung (nur für schueler.a, Schularbeit am ${datum})`);
    pruef((await s.locator('.ers-leuchtet').count()) === 0, 'fertig: nichts leuchtet mehr');
    await s.evaluate(() => window.scrollTo(0, 0));
    await shot(s, 'fertig', true);
    const ansehen = s.locator('[data-test="es-ansehen"]');
    const href = (await ansehen.count()) ? await ansehen.getAttribute('href') : '';
    pruef(/^\/(hochladen\/vorschau\/\d+|[^/]+\/[^/]+\/[^/]+)$/.test(href || ''), `„Lernseite öffnen“ verlinkt die Seite (echte Lernseite oder Vorschau: ${href})`);
    pruef((await text(ansehen)) === 'Lernseite öffnen', `ein Hauptknopf „Lernseite öffnen“ (${await text(ansehen)})`);
    pruef((await s.locator('[data-test="es-fertig"] .knopf.lime').count()) === 0 && (await s.locator('[data-test="es-abschluss"].ers-spaeter').count()) === 1 && (await s.locator('[data-test="es-mehr"].ers-spaeter').count()) === 1, '„Zur Startseite“ und „Noch eine Seite bauen“ nur als leise Links');
    await ansehen.click();
    await s.waitForURL((u) => u.pathname === href, { timeout: 15000 });
    pruef((await s.locator('.bk-seite').count()) >= 1, 'Seite wird angezeigt');
    pruef(href ? (await status(s, href)) === 200 : false, 'Seite lädt (200, kein 404)');
    await s.goto(B + '/erste-seite');
    await s.locator('[data-test="es-fertig"]').waitFor({ timeout: 15000 });
    await s.locator('[data-test="es-abschluss"]').click();
    await s.waitForURL((u) => u.pathname === '/', { timeout: 15000 });
    pruef(await warte(async () => hinweis(A, 'erste-seite-fertig'), 10000), '„Zur Startseite“ → Heute, hinweise_gesehen „erste-seite-fertig“');
    await s.reload();
    await s.waitForTimeout(500);
    pruef((await s.locator('[data-test="es-karte"]').count()) === 0 && (await s.locator('[data-test="es-start"]').count()) === 0, 'danach keine Karte und kein Start-Fenster mehr');

    console.log('4 Nur kurz umschauen → bisherige Tour');
    aufraeumen(A);
    frisch(A);
    const r = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(r);
    await r.locator('[data-test="es-start"]').waitFor({ timeout: 10000 });
    await r.locator('[data-test="es-start-tour"]').click();
    pruef(await warte(async () => da(r, '.tour-karte'), 10000), '„Nur kurz umschauen“ startet die Tour');
    pruef(!(await da(r, '[data-test="es-start"]')), 'Start-Fenster ist zu');
    await shot(r, 'tour');

    console.log('5 Handy-Breite, dunkel');
    frisch(A);
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
    seiten.push(h);
    pruef(await warte(async () => da(h, '[data-test="es-start"]'), 10000), 'Handy: Start-Fenster');
    const knoepfe = await h.locator('[data-test="es-start"] button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((x) => [x.left, x.right]));
    pruef(knoepfe.length >= 3 && knoepfe.every(([l, rr]) => l >= 0 && rr <= 391), 'Handy: Knöpfe passen in die Breite');
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: kein waagrechtes Scrollen');
    await shot(h, 'handy-start');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + '/erste-seite');
    await d.locator('[data-test="es-fach"]').waitFor({ timeout: 15000 });
    await d.locator('.ers-chip').first().click();
    await d.locator('[data-test="es-weiter"]').click();
    await d.locator('[data-test="es-stoff"]').waitFor({ timeout: 10000 });
    await d.check('#es-recht');
    await d.locator('button.ers-kachel', { hasText: 'Text einfügen' }).click();
    await d.fill('#es-text', TEXT);
    const farben = await d.locator('[data-test="es-stoff"] .ers-frage').evaluate((e) => [getComputedStyle(e).color, getComputedStyle(document.body).backgroundColor]);
    pruef(farben[0] !== farben[1], `dunkel: Textfarbe ${farben[0]} auf ${farben[1]}`);
    await shot(d, 'dunkel-assistent', true);

    console.log('6 Schalter aus: die Tour wie bisher');
    await stufe(admin, K, 'aus');
    frisch(A);
    const o = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(o);
    pruef(await warte(async () => da(o, '.tour-karte'), 10000), 'aus: neue Person bekommt die alte Tour');
    pruef((await o.locator('[data-test="es-start"]').count()) === 0, 'aus: kein Start-Fenster');
    pruef((await status(o, '/erste-seite')) === 404, 'aus: /erste-seite → 404');

    console.log('7 Lehrkraft: bauen und für den Kurs freigeben');
    await stufe(admin, K, 'alle');
    frisch(L);
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    pruef(await warte(async () => da(l, '[data-test="es-start"]'), 10000), 'lehrerin: Start-Fenster auf Heute');
    pruef((await text(l.locator('[data-test="es-start"] h2'))).includes('Ihre erste Seite'), 'Lehrkraft wird gesiezt');
    await l.locator('[data-test="es-start-bauen"]').click();
    await l.waitForURL((u) => u.pathname === '/erste-seite', { timeout: 15000 });
    await l.locator('[data-test="es-fach"]').waitFor({ timeout: 15000 });
    pruef((await text(l.locator('[data-test="es-fort"]'))).includes('1 von 4'), 'Lehrkraft: 4 Schritte');
    pruef((await l.locator('[data-test="es-fach-ki"]').count()) === 0, 'Lehrkraft: ohne „Weiß ich nicht“');
    await l.locator('.ers-chip', { hasText: /^\s*Mathematik\s*$/ }).first().click();
    await l.locator('#es-kurs').waitFor({ state: 'attached', timeout: 5000 });
    const kurse = await l.locator('#es-kurs option').evaluateAll((os) => os.map((x) => ({ v: x.value, t: x.textContent || '' })));
    const k9a = kurse.find((k) => k.v && k.t.includes('9a')) || kurse.find((k) => k.v);
    pruef(Boolean(k9a), `Kurs zur Auswahl (${kurse.map((k) => k.t).join(', ')})`);
    if (k9a) await l.selectOption('#es-kurs', k9a.v);
    await l.locator('[data-test="es-weiter"]').click();
    await l.locator('[data-test="es-stoff"]').waitFor({ timeout: 10000 });
    await l.check('#es-recht');
    await l.locator('button.ers-kachel', { hasText: 'Text einfügen' }).click();
    await l.fill('#es-text', TEXT);
    const lVorher = letzterBau(L);
    await l.locator('[data-test="es-bauen"]').click();
    pruef(await warte(async () => letzterBau(L) > lVorher, 20000), 'lehrerin: Stapel angelegt');
    const LBAU = letzterBau(L);
    pruef(k9a ? sql(`select coalesce(kurs_id::text, '') from stoff_bau where id = ${LBAU}`) === k9a.v : false, 'Stapel für den gewählten Kurs');
    const lErst = await bauAbwarten(l, 'lehrerin');
    if (lErst === 'es-bau') pruef(await warte(async () => (await l.locator('.ers-leuchtet').count()) >= 1, 5000), 'Lehrkraft: ein Punkt der Leiste leuchtet');
    pruef(await warte(async () => da(l, '[data-test="es-fertig"]'), 120000), `lehrerin: fertig gebaut (Status ${bauStatus(LBAU)})`);
    pruef(!['fehler', 'verworfen', ''].includes(bauStatus(LBAU)), `stoff_bau ohne Fehler (${bauStatus(LBAU)})`);
    const lAnsehen = await l.locator('[data-test="es-ansehen"]').getAttribute('href').catch(() => '');
    pruef(/^\/unterricht\/stoff\/seite\/\d+$/.test(lAnsehen || ''), `„Seite ansehen“ → Baukasten-Seite (${lAnsehen})`);
    const frei = l.locator('[data-test="es-freigeben"]');
    const freiKnopf = frei.locator('button.knopf');
    pruef((await freiKnopf.count()) === 1 && (await text(freiKnopf)).includes('freigeben'), `Freigeben-Knopf („${await text(freiKnopf)}“)`);
    await freiKnopf.click();
    pruef(await warte(async () => (await text(frei.locator('.meldung.ok'))).includes('Freigegeben'), 15000), 'Meldung „Freigegeben“');
    pruef(Number(sql(`select count(*) from stoff_bau, jsonb_array_elements(plan->'themen') t where id = ${LBAU} and t->>'status' = 'freigegeben'`)) >= 1, 'im Plan: Thema freigegeben');
    if (k9a) pruef(Number(sql(`select count(*) from kurs_thema where kurs_id = ${Number(k9a.v)} and thema_id in (select t->>'themaId' from stoff_bau, jsonb_array_elements(plan->'themen') t where id = ${LBAU})`)) >= 1, 'Thema hängt am Kurs');
    await l.evaluate(() => window.scrollTo(0, 0));
    await shot(l, 'lehrkraft-freigegeben', true);
    if (lAnsehen) pruef((await status(l, lAnsehen)) === 200, 'Lehrkraft: Seite lädt');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    try {
      aufraeumen(A);
      aufraeumen(L);
      for (const [id, v] of Object.entries(VORHER)) {
        sql(`update "user" set tour_gesehen_am = ${v.tour ? `'${q(v.tour)}'::timestamptz` : 'null'}, hinweise_gesehen = '${q(v.hinweise)}'::jsonb, mind14 = ${v.mind14} where id = '${id}'`);
      }
      if (EINWILLIGUNG_VORHER) sql(`update ki_einwilligung set version = '${q(EINWILLIGUNG_VORHER)}' where user_id = '${A}'`);
      else sql(`delete from ki_einwilligung where user_id = '${A}'`);
      for (const [k, v] of [[K, STUFE_VORHER], ['selbst_bauen', SB_VORHER]]) {
        if (v) sql(`update funktion_schalter set stufe = '${q(v)}' where schluessel = '${k}'`);
        else sql(`delete from funktion_schalter where schluessel = '${k}'`);
      }
      sql(`delete from rate_limit; delete from login_fehlversuch`);
    } catch (e) { console.log('  (Aufräumen:', String(e.message).split('\n')[0], ')'); fail++; }
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

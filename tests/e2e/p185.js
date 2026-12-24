// p185 · „Heute“ arbeitet mit dir – Schalter „heute_gestern“, „fehler_revanche“, „plan_anpassen“
//   (app/heute-interaktiv-laden.tsx, app/HeuteInteraktiv.tsx, lib/heute-gestern*.ts, lib/fehler-training.ts revancheLesen,
//   lib/dranbleiben*.ts planAnpassen/verpassteVerteilen). Reine Regeln: tests/einheit/heute-interaktiv.ts.
// Daten per SQL für schueler.a: gestriges Ergebnis (Prüfungsmodus 6 von 8, 2 Fehler offen), ein fälliger Fehler (Quiz,
//   vor 2 Tagen eingetragen), Lernplan mit zwei ausgelassenen Tagen. Andere Lern-Spuren der Person werden für den Test
//   zur Seite geschoben (und danach zurück), damit „gestern“ wirklich das Neueste ist.
// 1 Heute: Zeile „Gestern: P185 Brüche 6 von 8 … 2 offenen … 3 Minuten“ mit Knopf ins Fehlerheft; genau EIN Hinweis:
//   „Lernplan angepasst“ („Die offenen Themen sind jetzt auf …“), die Kurz-Revanche wartet; Plan in der DB verteilt; Neuladen schiebt nicht neu
//   (idempotent); Screenshot hell
// 2 Rückgängig: Plan wie vorher (ausgelassene Tage behalten), Hinweis weg, wird nicht wieder verteilt
// 3 Jetzt die Kurz-Revanche (Fehler-Training aus!): falsch → „Noch nicht“, Stufe 0, morgen wieder; nächster Tag (per SQL)
//   richtig → Stufe 1, in 1 Tag wieder; Stufe 4 richtig → gelernt (erledigt); „Später“ blendet für heute aus
// 4 Dranbleiben: frisch ausgelassen → Hinweis + „verschoben auf …“ + „neu dazu“; „Passt“ → gesehen, kein Hinweis mehr
// 5 Reduzierte Bewegung: Hinweis ohne Animation
// 6 Handy 390 px dunkel und Desktop dunkel: kein waagrechtes Scrollen; Screenshots
// 7 Schalter aus: alte Begrüßung, keine Revanche, kein Hinweis, Plan bleibt unverändert (Heute und Dranbleiben)
// Am Ende: Testdaten weg, Lern-Spuren zurück, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P185_BILDER || path.join(__dirname, 'shots');
const ALEX = '/mnt/project-files/interaktiv-ausbau/heute/';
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
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const bilder = [];
async function shot(p, name, voll = false) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const datei = path.join(SHOTS, `p185-${name}.png`);
  await p.screenshot({ path: datei, fullPage: voll });
  bilder.push([datei, name]);
}

const SCHALTER = ['heute_gestern', 'fehler_revanche', 'plan_anpassen', 'tagesziel', 'fehlerheft', 'fehler_training'];
const VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const A = sql(`select id from "user" where username = 'schueler.a'`);
const HEUTE = sql(`select (now() at time zone 'Europe/Vienna')::date`);
const tag = (n) => sql(`select ((now() at time zone 'Europe/Vienna')::date + ${n})::text`);
const DRAN_VORHER = sql(`select coalesce((select lernplaene::text from dranbleiben where user_id = '${A}'), '')`);
const q = (s) => s.replace(/'/g, "''");

/** Lern-Spuren der Person (anderer Tests) für die Dauer des Tests zur Seite schieben – und wieder zurück */
function spurenWeg() {
  sql(`create table if not exists p185_sicherung (tabelle text, id int, erledigt boolean, geuebt_am timestamptz, aktualisiert_am timestamptz, erstellt_am timestamptz)`);
  sql(`insert into p185_sicherung select 'seitenaufruf', id, null, null, null, erstellt_am from seitenaufruf where user_id = '${A}' and erstellt_am > now() - interval '40 days';
    update seitenaufruf set erstellt_am = erstellt_am - interval '60 days' where id in (select id from p185_sicherung where tabelle = 'seitenaufruf');
    insert into p185_sicherung select 'uebungs_versuch', id, null, null, null, erstellt_am from uebungs_versuch where user_id = '${A}' and erstellt_am > now() - interval '40 days';
    update uebungs_versuch set erstellt_am = erstellt_am - interval '60 days' where id in (select id from p185_sicherung where tabelle = 'uebungs_versuch');
    insert into p185_sicherung select 'fehlerheft', id, erledigt, geuebt_am, aktualisiert_am, null from fehlerheft where user_id = '${A}';
    update fehlerheft set erledigt = true, geuebt_am = null, aktualisiert_am = aktualisiert_am - interval '60 days' where id in (select id from p185_sicherung where tabelle = 'fehlerheft')`);
}
function spurenZurueck() {
  sql(`create table if not exists p185_sicherung (tabelle text, id int, erledigt boolean, geuebt_am timestamptz, aktualisiert_am timestamptz, erstellt_am timestamptz)`);
  sql(`update seitenaufruf s set erstellt_am = x.erstellt_am from p185_sicherung x where x.tabelle = 'seitenaufruf' and x.id = s.id;
    update uebungs_versuch s set erstellt_am = x.erstellt_am from p185_sicherung x where x.tabelle = 'uebungs_versuch' and x.id = s.id;
    update fehlerheft s set erledigt = x.erledigt, geuebt_am = x.geuebt_am, aktualisiert_am = x.aktualisiert_am from p185_sicherung x where x.tabelle = 'fehlerheft' and x.id = s.id;
    drop table p185_sicherung`);
}
function aufraeumen() {
  sql(`delete from fehlerheft where user_id = '${A}' and (quelle like 'p185%' or quelle in (select 'set:' || id from uebungsset where user_id = '${A}' and titel like 'P185%'));
    delete from uebungsset where user_id = '${A}' and titel like 'P185%';
    delete from rate_limit; delete from login_fehlversuch`);
  if (DRAN_VORHER) sql(`update dranbleiben set lernplaene = '${q(DRAN_VORHER)}'::jsonb where user_id = '${A}'`);
  else sql(`delete from dranbleiben where user_id = '${A}'`);
}

const quiz = (frage) => JSON.stringify({ id: 'p185-q', typ: 'quiz', titel: '', fragen: [{ frage, antworten: ['1', '4/8', '3/16'], richtig: 0, erklaerung: '' }] });
const erklaeren = (n) => JSON.stringify({ id: `p185-e${n}`, typ: 'erklaeren', titel: '', fragen: [{ frage: `P185 Erkläre Aufgabe ${n}`, muster: 'x' }] });
let SET = 0;
let FEHLER = 0;
function datenAnlegen() {
  // gestern: Prüfungsmodus 6 von 8, dazu 2 offene Fehler aus diesem Set (Typ „erklaeren“ – kommen nicht als Revanche)
  SET = Number(sql(`insert into uebungsset (user_id, titel, fach, status, anzahl, erstellt_am) values ('${A}', 'P185 Brüche', 'mathematik', 'fertig', 8, now() - interval '1 day') returning id`).split('\n')[0]);
  sql(`insert into uebungs_versuch (set_id, user_id, modus, richtig, gesamt, note, erstellt_am) values (${SET}, '${A}', 'pruefung', 6, 8, 2, now() - interval '1 day')`);
  for (const n of [1, 2]) sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, titel, frage, deine, loesung, block, erstellt_am, aktualisiert_am) values ('${A}', 'set:${SET}:e${n}', 'set:${SET}', 'mathematik', 'P185 Brüche', 'P185 Erkläre ${n}', '', 'x', '${q(erklaeren(n))}'::jsonb, now() - interval '1 day', now() - interval '1 day')`);
  // fälliger Fehler: Quiz, vor 2 Tagen eingetragen
  FEHLER = Number(sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, titel, frage, deine, loesung, block, erstellt_am, aktualisiert_am) values ('${A}', 'p185:revanche', 'p185', 'mathematik', 'P185 Bruchrechnen', 'P185 Was ist 3/4 + 1/4?', '4/8', '1', '${q(quiz('P185 Was ist 3/4 + 1/4?'))}'::jsonb, now() - interval '2 days', now() - interval '2 days') returning id`).split('\n')[0]);
}
/** Lernplan mit zwei ausgelassenen Tagen (vorgestern, gestern), Prüfung in 4 Tagen */
function planSetzen() {
  const p = (id) => ({ id: `p185-${id}`, titel: `P185 Thema ${id}`, unter: 'P185', href: '/faecher' });
  const t = (n, punkte, wiederholen = false) => ({ datum: tag(n), punkte: punkte.map(p), wiederholen, erledigt: false });
  const plan = [{ pruefungRef: 'p185', titel: 'Test: P185 Bruchrechnen', fach: 'mathematik', fachName: 'Mathematik', datum: tag(4), erstelltAm: new Date().toISOString(), tage: [t(-2, ['X']), t(-1, ['Y']), t(0, ['Z']), t(1, [], true), t(2, ['W']), t(3, [], true)] }];
  sql(`insert into dranbleiben (user_id, lernplaene) values ('${A}', '${q(JSON.stringify(plan))}'::jsonb) on conflict (user_id) do update set lernplaene = excluded.lernplaene`);
}
const planDb = () => JSON.parse(sql(`select lernplaene::text from dranbleiben where user_id = '${A}'`)).find((x) => x.pruefungRef === 'p185');
const tagDb = (plan, n) => plan.tage.find((x) => x.datum === tag(n));

/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, K, wert) {
  // networkidle: erst wählen, wenn das Skript der Seite da ist – sonst geht die Auswahl verloren und es wird nichts gespeichert
  await admin.goto(B + '/admin/tester', { waitUntil: 'networkidle' });
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  // freigegebene Funktionen („fertig“, z. B. fehlerheft) haben keine Auswahl – die sind ohnehin an
  if ((await sel.count()) === 0) return;
  if ((await sel.inputValue()) === wert) return;
  await sel.selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}
const keinScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

(async () => {
  aufraeumen();
  spurenZurueck(); // falls ein abgebrochener Lauf etwas zur Seite geschoben hat
  spurenWeg();
  datenAnlegen();
  planSetzen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    for (const k of ['heute_gestern', 'fehler_revanche', 'plan_anpassen', 'tagesziel', 'fehlerheft']) await stufe(admin, k, 'alle');
    // die Kurz-Revanche muss auch ohne Fehler-Training laufen
    await stufe(admin, 'fehler_training', 'aus');

    console.log('1 Heute: gestern + genau ein Hinweis (Lernplan)');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + '/');
    const zeile = await text(s.locator('[data-test="heute-gestern"]'));
    pruef(/Gestern/.test(zeile) && zeile.includes('6 von 8') && zeile.includes('3 Minuten') && /2 offenen/.test(zeile), `Zeile mit Bezug: „${zeile.slice(0, 110)}“`);
    const knopf = s.locator('[data-test="heute-gestern-knopf"]');
    pruef((await knopf.getAttribute('href')) === '/uebungen/fehlerheft?fach=mathematik', 'Knopf führt zu den offenen Fehlern');
    const hinweis = await text(s.locator('[data-test="plan-hinweis"]'));
    pruef(hinweis.includes('jetzt auf') && hinweis.includes('heute und morgen'), `Hinweis: „${hinweis.slice(0, 90)}“`);
    pruef((await s.locator('[data-test="heute-revanche"]').count()) === 0, 'nur EIN Hinweis: die Kurz-Revanche wartet');
    let plan = planDb();
    pruef(plan.anpassung && tagDb(plan, -2).punkte.length === 0 && tagDb(plan, -2).verschobenNach.length === 1 && tagDb(plan, 1).punkte[0]?.id === 'p185-X' && tagDb(plan, 0).punkte.some((x) => x.id === 'p185-Y') && tagDb(plan, 3).punkte.length === 0, 'DB: X → morgen, Y → heute, Wiederholungstag frei');
    await shot(s, '01-heute-gestern-und-plan-hell');
    const vorher = JSON.stringify(plan);
    await s.reload();
    pruef(JSON.stringify(planDb()) === vorher, 'Neuladen schiebt nichts neu (idempotent)');

    console.log('2 Rückgängig');
    await s.click('[data-test="plan-rueckgaengig"]');
    await s.locator('[data-test="plan-hinweis-zurueck"]').waitFor({ timeout: 10000 });
    plan = planDb();
    pruef(!plan.anpassung && tagDb(plan, -2).punkte[0]?.id === 'p185-X' && tagDb(plan, -1).punkte[0]?.id === 'p185-Y' && (plan.behalten || []).length === 2, 'Plan wie vorher, ausgelassene Tage behalten');
    await s.goto(B + '/');
    pruef((await s.locator('[data-test="plan-hinweis"]').count()) === 0 && !planDb().anpassung, 'nach Rückgängig: kein Hinweis, nicht wieder verteilt');

    console.log('3 Kurz-Revanche');
    const karte = s.locator('[data-test="heute-revanche"]');
    pruef((await karte.count()) === 1 && (await text(karte)).includes('P185 Was ist 3/4'), 'Kurz-Revanche mit genau einer Aufgabe');
    pruef((await s.locator('[data-test="heute-fehler-training"]').count()) === 0, 'keine doppelte Zeile „Heute dran“');
    await shot(s, '02-heute-kurz-revanche-hell');
    await karte.locator('.bk-antwort').nth(1).click();
    await karte.locator('.bk-quiz .knopf:not(.geist)').click();
    await karte.locator('[data-test="heute-revanche-rueck"]').waitFor({ timeout: 10000 });
    pruef((await karte.locator('[data-test="heute-revanche-rueck"]').getAttribute('data-art')) === 'falsch' && (await text(karte)).includes('Noch nicht'), 'falsch: freundlich, ohne Schuld');
    let f = sql(`select stufe || '|' || (faellig_am > now()) || '|' || wie_oft from fehlerheft where id = ${FEHLER}`);
    pruef(f === '0|true|2', `falsch: Stufe 0, morgen wieder, wie_oft +1 (${f})`);
    await s.reload();
    pruef((await s.locator('[data-test="heute-revanche"]').count()) === 0, 'höchstens eine Revanche pro Tag');
    // „nächster Tag“: wieder fällig, heute noch nicht geübt
    sql(`update fehlerheft set faellig_am = now() - interval '1 minute', geuebt_am = now() - interval '1 day' where id = ${FEHLER}`);
    await s.reload();
    await karte.locator('.bk-antwort').first().click();
    await karte.locator('.bk-quiz .knopf:not(.geist)').click();
    await karte.locator('[data-test="heute-revanche-rueck"]').waitFor({ timeout: 10000 });
    const r1 = await text(karte.locator('[data-test="heute-revanche-rueck"]'));
    f = sql(`select stufe || '|' || ((faellig_am at time zone 'Europe/Vienna')::date - (now() at time zone 'Europe/Vienna')::date) || '|' || erledigt from fehlerheft where id = ${FEHLER}`);
    pruef(r1.includes('Richtig') && r1.includes('Stufe 1/4') && f === '1|1|false', `richtig: Stufe 1, morgen wieder (${f}; „${r1.slice(0, 60)}“)`);
    await shot(s, '03-heute-revanche-richtig-hell');
    // letzte Stufe → gelernt
    sql(`update fehlerheft set stufe = 4, faellig_am = now() - interval '1 minute', geuebt_am = null where id = ${FEHLER}`);
    await s.reload();
    await karte.locator('.bk-antwort').first().click();
    await karte.locator('.bk-quiz .knopf:not(.geist)').click();
    await karte.locator('[data-test="heute-revanche-rueck"]').waitFor({ timeout: 10000 });
    pruef((await karte.locator('[data-test="heute-revanche-rueck"]').getAttribute('data-art')) === 'gelernt' && sql(`select erledigt from fehlerheft where id = ${FEHLER}`) === 't', 'Stufe 4 richtig: gelernt, erledigt');
    pruef(await warte(async () => (await s.locator('.wow-lob, .wow-frisch').count()) > 0, 2000), 'Abhak-Moment (wow)');
    await shot(s, '04-heute-revanche-gelernt-hell');
    // „Später“
    sql(`update fehlerheft set stufe = 1, erledigt = false, faellig_am = now() - interval '1 minute', geuebt_am = null where id = ${FEHLER}`);
    await s.reload();
    await s.click('[data-test="heute-revanche-weg"]');
    pruef((await karte.count()) === 0, '„Später“ blendet aus');
    const keks = await s.evaluate(() => document.cookie);
    await s.reload();
    pruef((await karte.count()) === 0, `… für heute (auch nach Neuladen; ${keks.match(/revanche_weg=[^;]*/)?.[0]})`);
    await s.context().clearCookies({ name: 'revanche_weg' });

    console.log('4 Dranbleiben');
    planSetzen();
    await s.goto(B + '/uebungen/dranbleiben');
    const dh = await text(s.locator('[data-test="plan-hinweis"]'));
    const liste = s.locator('[data-test="lernplan-rueckwaerts"][data-pruefung="p185"]');
    pruef(dh.includes('jetzt auf') && (await s.locator('[data-test="plan-hinweis"]').count()) === 1, 'Hinweis auf Dranbleiben (einmal)');
    pruef((await liste.locator('[data-test="plan-verschoben"]').count()) === 2 && (await liste.locator('[data-dazu]').count()) === 2, 'ausgelassene Tage: „verschoben auf …“, Themen „neu dazu“');
    pruef((await liste.locator('.lp-tag.pa-verschoben').first().evaluate((e) => getComputedStyle(e).color)) !== 'rgb(255, 0, 0)', 'kein roter Rückstand');
    await shot(s, '05-dranbleiben-plan-angepasst-hell', true);
    await s.click('[data-test="plan-passt"]');
    await warte(() => planDb().anpassung?.gesehen === true);
    pruef(planDb().anpassung?.gesehen === true, '„Passt“: gesehen');
    await s.goto(B + '/');
    pruef((await s.locator('[data-test="plan-hinweis"]').count()) === 0, 'danach kein Hinweis mehr auf Heute');

    console.log('5 Reduzierte Bewegung');
    planSetzen();
    const r = await login(b, 'schueler.a', 'schueler.apass1', { reducedMotion: 'reduce' });
    seiten.push(r);
    await r.goto(B + '/');
    pruef((await r.locator('[data-test="plan-hinweis"]').evaluate((e) => getComputedStyle(e).animationName)) === 'none', 'reduzierte Bewegung: keine Animation');
    const bewegt = await s.goto(B + '/').then(() => s.locator('[data-test="plan-hinweis"]').evaluate((e) => getComputedStyle(e).animationName));
    pruef(bewegt === 'pa-rein', `mit Bewegung: kurze Animation (${bewegt})`);

    console.log('6 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true });
    seiten.push(h);
    await h.goto(B + '/');
    pruef(await keinScroll(h), 'Handy: kein waagrechtes Scrollen (Heute)');
    await shot(h, '06-heute-handy-dunkel', true);
    await h.goto(B + '/uebungen/dranbleiben');
    pruef(await keinScroll(h), 'Handy: kein waagrechtes Scrollen (Dranbleiben)');
    await shot(h, '07-dranbleiben-handy-dunkel', true);
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await s.click('[data-test="plan-passt"]');
    await warte(() => planDb().anpassung?.gesehen === true);
    await d.goto(B + '/');
    const farbe = await d.locator('[data-test="heute-revanche"]').evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
    pruef(farbe[0] !== farbe[1] && (await keinScroll(d)), `dunkel: Revanche lesbar (${farbe.join(' auf ')})`);
    await shot(d, '08-heute-revanche-dunkel');

    console.log('7 Schalter aus');
    for (const k of ['heute_gestern', 'fehler_revanche', 'plan_anpassen']) await stufe(admin, k, 'aus');
    planSetzen();
    const roh = sql(`select lernplaene::text from dranbleiben where user_id = '${A}'`);
    await s.goto(B + '/');
    pruef((await s.locator('[data-test="heute-gestern"]').count()) === 0 && (await s.locator('.heute-kopf .lead').count()) === 1, 'aus: alte Begrüßung');
    pruef((await s.locator('[data-test="heute-revanche"], [data-test="plan-hinweis"]').count()) === 0, 'aus: keine Revanche, kein Hinweis');
    await s.goto(B + '/uebungen/dranbleiben');
    pruef((await s.locator('[data-test="plan-verschoben"], [data-test="plan-hinweis"]').count()) === 0 && sql(`select lernplaene::text from dranbleiben where user_id = '${A}'`) === roh, 'aus: Plan bleibt, wie er war');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    aufraeumen();
    spurenZurueck();
    for (const k of SCHALTER) {
      if (VORHER[k]) sql(`update funktion_schalter set stufe = '${VORHER[k]}' where schluessel = '${k}'`);
      else sql(`insert into funktion_schalter (schluessel, stufe) values ('${k}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    }
    await b.close();
    // Screenshots für Alex
    try {
      fs.mkdirSync(ALEX, { recursive: true });
      for (const [datei, name] of bilder) fs.copyFileSync(datei, path.join(ALEX, `${name}.png`));
    } catch { /* Netzlaufwerk nicht da (CI) – egal */ }
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

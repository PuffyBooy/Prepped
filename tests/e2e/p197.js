// p197 · Wochenziel statt Tages-Serie – Schalter „wochenziel“ (Vorgabe „tester“)
//   app/HeuteDranKarten.tsx (WochenzielKarte), lib/wochenziel.ts (Regeln), lib/dranbleiben-heute.ts (lerntageLesen),
//   app/konto/WochenzielWahl.tsx + wochenziel-aktionen.ts (Konto → Darstellung), Spalte dranbleiben.wochen_ziel (0078).
// Eigene Personen in den Klassen von schueler.a: p197.a (Tester), p197.b (kein Tester).
// 1 Lerntage aus verschiedenen Quellen: Montag bis gestern je eine Aktivität (Übungsset, Aufgabe, Fehler geübt,
//   Lerntag mit Aufgaben – reihum); letzter Sonntag zählt nicht (andere Woche); heute nur kurz (30 s, ein Seitenaufruf)
//   zählt nicht; jede Quelle macht heute zum Lerntag; ein zweiter Seitenaufruf 3 Minuten später zählt.
//   Ausweichtag/erreicht wie lib/wochenziel.ts.
// 2 Konto → Darstellung: Ziel 3 wählen → dranbleiben.wochen_ziel = 3, die Karte zeigt „von 3“
// 3 Dunkel + Handy: kein waagrechtes Scrollen
// 4 Schalter aus: keine Karte, kein Abschnitt im Konto; p197.b (kein Tester) sieht beides nicht
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
async function login(b, n, opt, pw = PW) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const keinScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function stufe(admin, K, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p110)
  for (const aktion of ['wieder', 'test']) {
    const z = admin.locator(`#schalter-fertig tr[data-schalter="${K}"] [data-aktion="${aktion}"]`);
    if (!(await z.count())) continue;
    await z.locator('button').first().click();
    await z.locator('button[data-bestaetigen]').click();
    await z.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) return;
  await sel.selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 30000 });
  await admin.waitForTimeout(300);
}

const PW = 'schueler.apass1';
const PERSONEN = [['p197.a', true], ['p197.b', false]];
const A = 'p197_a-id';
const HEUTE = `(now() at time zone 'Europe/Vienna')::date`;
const MONTAG = `date_trunc('week', ${HEUTE})::date`;
const wien = (datum, zeit = '12:00') => `((${datum}) + time '${zeit}') at time zone 'Europe/Vienna'`;
const SCHALTER = ['wochenziel'];
const VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));

/** wie lib/wochenziel.ts wochenStand (nur die Zahlen) – Wochentag 0 = Montag */
function erwartet(gelernt, heuteGelernt, wochentag, ziel) {
  const offen = 6 - wochentag + (heuteGelernt ? 0 : 1);
  const g = gelernt + (heuteGelernt ? 1 : 0);
  const ohne = g + offen >= ziel;
  let joker = ohne || g >= ziel ? 'frei' : 'eingesetzt';
  const erreicht = g >= ziel || (joker === 'eingesetzt' && g >= ziel - 1);
  const knapp = !erreicht && g + offen + 1 < ziel;
  if (knapp) joker = 'frei';
  return { gelernt: g, joker, erreicht: erreicht ? 'ja' : 'nein' };
}
const karte = async (p) => {
  const k = p.locator('[data-test="wochenziel"]');
  if (!(await k.count())) return null;
  return { gelernt: Number(await k.getAttribute('data-gelernt')), ziel: Number(await k.getAttribute('data-ziel')), joker: await k.getAttribute('data-joker'), erreicht: await k.getAttribute('data-erreicht') };
};

function aufraeumen() {
  sql(`delete from seitenaufruf where user_id like 'p197_%';
    delete from "user" where username like 'p197.%';
    delete from rate_limit; delete from login_fehlversuch`);
}
let VORTAGE = 0; // Lerntage Montag bis gestern
let SET = 0;
function datenAnlegen() {
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen, neuigkeiten_gesehen_am)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'Pia', 'P197', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb, now() from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select klasse_id, '${id}-id', rolle from klassen_mitglied where user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const set = sql(`insert into uebungsset (user_id, titel, fach, themen, arten, schwierigkeit, anzahl, bloecke, status) values ('${A}', 'P197 Set', 'mathematik', '[]', '["quiz"]', 'gemischt', 5, '[]', 'fertig') returning id`).split('\n')[0];
  SET = set;
  VORTAGE = Number(sql(`select extract(isodow from ${HEUTE})::int - 1`));
  for (let i = 0; i < VORTAGE; i++) {
    const d = `${MONTAG} + ${i}`;
    if (i % 4 === 0) sql(`insert into uebungs_versuch (set_id, user_id, modus, richtig, gesamt, note, erstellt_am) values (${set}, '${A}', 'ueben', 4, 5, 2, ${wien(d)})`);
    if (i % 4 === 1) sql(`insert into aufgabe_antwort (user_id, quelle, block_id, nr, richtig, erstellt_am, zuletzt_am) values ('${A}', 'p197', 'p197-${i}', 0, true, ${wien(d)}, ${wien(d)})`);
    if (i % 4 === 2) sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, titel, frage, deine, loesung, block, geuebt_am) values ('${A}', 'p197:${i}', 'p197', 'mathematik', 'P197', 'P197 Frage', 'b', 'a', '{}'::jsonb, ${wien(d)})`);
    if (i % 4 === 3) sql(`insert into lern_tag (user_id, tag, aufgaben, sekunden) values ('${A}', ${d}, 3, 200)`);
  }
  // andere Woche: zählt nicht
  sql(`insert into lern_tag (user_id, tag, aufgaben, sekunden) values ('${A}', ${MONTAG} - 1, 5, 600)`);
  // heute nur kurz: 30 Sekunden, ein Seitenaufruf – zählt (noch) nicht
  sql(`insert into lern_tag (user_id, tag, aufgaben, sekunden) values ('${A}', ${HEUTE}, 0, 30)`);
  sql(`insert into seitenaufruf (user_id, thema_id, erstellt_am) values ('${A}', 'mathematik/lineare-funktionen/stoff', ${wien(HEUTE, '00:01')})`);
}

(async () => {
  aufraeumen();
  datenAnlegen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const a = await login(b, 'p197.a');
    seiten.push(a);
    await a.goto(B + '/');

    console.log(`1 Lerntage (heute ist Wochentag ${VORTAGE + 1}, ${VORTAGE} Lerntage davor)`);
    let k = await karte(a);
    pruef(k !== null, 'Karte „Wochenziel“ da');
    let soll = erwartet(VORTAGE, false, VORTAGE, 5);
    pruef(k && k.ziel === 5, 'Vorgabe: 5 Lerntage');
    pruef(k && k.gelernt === soll.gelernt, `${soll.gelernt} Lerntage (letzter Sonntag und heute kurz zählen nicht) – Karte: ${k && k.gelernt}`);
    pruef(k && k.joker === soll.joker && k.erreicht === soll.erreicht, `Ausweichtag ${soll.joker}, erreicht ${soll.erreicht} (Karte: ${k && k.joker}, ${k && k.erreicht})`);
    const tage = a.locator('[data-test="wochen-tag"]');
    pruef((await tage.count()) === 7, 'sieben Tage Mo–So');
    pruef((await a.locator('[data-test="wochen-tag"][data-gelernt]').count()) === soll.gelernt, 'markierte Tage = Lerntage');
    const montag = sql(`select to_char(${MONTAG}, 'YYYY-MM-DD')`);
    pruef((await tage.first().getAttribute('data-datum')) === montag, `Woche beginnt am Montag (${montag})`);
    pruef(/von 5 Lerntagen/.test(await a.locator('[data-test="wochenziel"] .wz-text').innerText()), 'Text „… von 5 Lerntagen“');
    pruef((await a.locator('[data-test="wochenziel"] .beta-abzeichen, [data-test="wochenziel"] [class*="beta"]').count()) >= 1, 'Beta-Abzeichen');

    // jede Quelle macht „heute“ zum Lerntag (unabhängig vom Wochentag des Testlaufs)
    const quellen = [
      ['Übungsset', `insert into uebungs_versuch (set_id, user_id, modus, richtig, gesamt, note, erstellt_am) values (${SET}, '${A}', 'ueben', 1, 5, 5, now())`, `delete from uebungs_versuch where user_id = '${A}' and erstellt_am > now() - interval '1 hour'`],
      ['Aufgabe', `insert into aufgabe_antwort (user_id, quelle, block_id, nr, richtig) values ('${A}', 'p197', 'p197-heute', 0, false)`, `delete from aufgabe_antwort where user_id = '${A}' and block_id = 'p197-heute'`],
      ['Fehler geübt', `insert into fehlerheft (user_id, schluessel, quelle, fach, titel, frage, deine, loesung, block, geuebt_am) values ('${A}', 'p197:heute', 'p197', 'mathematik', 'P197', 'P197 Frage', 'b', 'a', '{}'::jsonb, now())`, `delete from fehlerheft where user_id = '${A}' and schluessel = 'p197:heute'`],
      ['Lerntag mit Aufgaben', `update lern_tag set aufgaben = 1 where user_id = '${A}' and tag = ${HEUTE}`, `update lern_tag set aufgaben = 0 where user_id = '${A}' and tag = ${HEUTE}`],
      ['Lerntag 2 Minuten', `update lern_tag set sekunden = 130 where user_id = '${A}' and tag = ${HEUTE}`, `update lern_tag set sekunden = 30 where user_id = '${A}' and tag = ${HEUTE}`],
    ];
    for (const [name, rein, raus] of quellen) {
      sql(rein);
      await a.reload();
      const g = (await karte(a))?.gelernt;
      sql(raus);
      pruef(g === VORTAGE + 1, `heute zählt durch: ${name} (${g})`);
    }
    await a.reload();
    pruef((await karte(a))?.gelernt === VORTAGE, 'wieder ohne heute');

    // zweiter Seitenaufruf 3 Minuten später → heute zählt
    sql(`insert into seitenaufruf (user_id, thema_id, erstellt_am) values ('${A}', 'mathematik/lineare-funktionen/uebungen', ${wien(HEUTE, '00:04')})`);
    await a.reload();
    k = await karte(a);
    soll = erwartet(VORTAGE, true, VORTAGE, 5);
    pruef(k && k.gelernt === soll.gelernt && k.joker === soll.joker, `zwei Seitenaufrufe, 3 Min auseinander: heute zählt (${k && k.gelernt}, Ausweichtag ${k && k.joker})`);
    pruef((await a.locator('[data-test="wochen-tag"].heute[data-gelernt]').count()) === 1, 'heute markiert');

    console.log('2 Ziel im Konto');
    await a.click('[data-test="wochenziel"] a[href*="wochenziel"]');
    await a.waitForURL(/\/konto\/darstellung/);
    const wahl = a.locator('[data-test="konto-wochenziel"]');
    pruef((await wahl.count()) === 1, 'Konto → Darstellung: Abschnitt Wochenziel');
    pruef((await a.locator('[data-test="wochenziel-5"]').getAttribute('aria-checked')) === 'true', '5 ist gewählt');
    await a.click('[data-test="wochenziel-3"]');
    await wahl.locator('.meldung.ok').waitFor({ timeout: 10000 });
    pruef(await warte(() => sql(`select wochen_ziel from dranbleiben where user_id = '${A}'`) === '3'), 'gespeichert: wochen_ziel = 3');
    await a.reload();
    pruef((await a.locator('[data-test="wochenziel-3"]').getAttribute('aria-checked')) === 'true', 'nach dem Neuladen: 3 gewählt');
    await a.goto(B + '/');
    k = await karte(a);
    soll = erwartet(VORTAGE, true, VORTAGE, 3);
    pruef(k && k.ziel === 3 && k.joker === soll.joker && k.erreicht === soll.erreicht, `Karte: Ziel 3, Ausweichtag ${k && k.joker}, erreicht ${k && k.erreicht}`);
    pruef((await a.locator('[data-test="wochenziel"] .wz-felder i').count()) === 3, 'drei Felder');

    console.log('3 Dunkel + Handy');
    const h = await login(b, 'p197.a', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(B + '/');
    pruef((await h.locator('[data-test="wochenziel"]').isVisible()) && (await keinScroll(h)), 'Handy dunkel: Karte sichtbar, kein waagrechtes Scrollen');
    await h.goto(B + '/konto/darstellung');
    pruef((await h.locator('[data-test="konto-wochenziel"]').isVisible()) && (await keinScroll(h)), 'Handy: Konto-Abschnitt, kein waagrechtes Scrollen');

    console.log('4 Schalter aus');
    const admin = await login(b, 'admin', {}, 'testtest1234');
    await stufe(admin, 'wochenziel', 'aus');
    await a.goto(B + '/');
    pruef((await a.locator('[data-test="wochenziel"]').count()) === 0, 'aus: keine Karte');
    await a.goto(B + '/konto/darstellung');
    pruef((await a.locator('[data-test="konto-wochenziel"]').count()) === 0, 'aus: kein Abschnitt im Konto');
    await stufe(admin, 'wochenziel', 'tester');
    const nb = await login(b, 'p197.b');
    seiten.push(nb);
    await nb.goto(B + '/');
    pruef((await nb.locator('[data-test="wochenziel"]').count()) === 0, 'kein Tester: keine Karte');
    await nb.goto(B + '/konto/darstellung');
    pruef((await nb.locator('[data-test="konto-wochenziel"]').count()) === 0, 'kein Tester: kein Abschnitt im Konto');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    aufraeumen();
    for (const k of SCHALTER) {
      if (VORHER[k]) sql(`update funktion_schalter set stufe = '${VORHER[k]}' where schluessel = '${k}'`);
      else sql(`delete from funktion_schalter where schluessel = '${k}'`);
    }
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

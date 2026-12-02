// Etappe 5 · Prüfungskalender und „Wer lernt was“ in Gruppen (Schalter „pruefungskalender“ und „wer_lernt_was“,
// lib/pruefungskalender.ts, lib/lernplan.ts, lib/wer-lernt-was.ts, components/GruppenKalender.tsx, MeinLernplan.tsx,
// WerLerntWas.tsx, PruefungThemenWahl.tsx, app/gruppen/[id], app/konto/daten mit LernenZeigen):
// 1 Schalter: schueler.a (Tester) sieht oben den Prüfungskalender; schueler.c ohne Tester-Haken sieht die Seite wie bisher
//   („Nächste Prüfung“, kein Kalender, kein „Wer lernt was“, im Konto kein Schalter, beim Eintragen keine Themen-Wahl)
// 2 schueler.a trägt eine Prüfung in 5 Tagen ein und kreuzt den Lernstoff der Gruppe an → pruefung.themen; Countdown
//   „noch 5 Tage“, Tag im Monatsblatt markiert, „Mein Lernplan“ 0/2 mit „Heute dran: P94 Teil 1“
// 3 Abhaken auf der Prüfungsseite → in der Gruppe 1/2 und „Heute dran: P94 Teil 2“; schueler.c (eigene Häkchen) 0/2
// 4 Wer lernt was: schueler.c öffnet eine Lernseite der Gruppe → steht mit Thema und „heute“ da; Thema aus einer anderen
//   Gruppe von schueler.c und Ergebnisse eines Übungssets erscheinen nicht; eigener Eintrag von vor 2 Tagen „vor 2 Tagen“;
//   der Admin (kein Mitglied) sieht den Abschnitt nicht
// 5 Konto → Daten & Privatsphäre: schueler.c schaltet „In meinen Gruppen zeigen, was ich lerne“ aus → verschwindet
// Testdaten mit „P94“ / „p94-“. Am Ende: Gruppen, Themen, Seiten, Aufrufe, Sets weg; Tester- und lernen_zeigen-Werte zurück.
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
const vorher = sql(`select username || ':' || tester || ':' || lernen_zeigen from "user" where username in ('schueler.a', 'schueler.c')`).split('\n');
const IN5 = sql(`select ((now() at time zone 'Europe/Vienna')::date + 5)::text`);
const THEMA = 'mathematik/p94-brueche';
const GEHEIM = 'mathematik/p94-geheim';

function aufraeumen() {
  sql(`delete from seitenaufruf where thema_id like 'mathematik/p94-%';
    delete from uebungsset where titel like 'P94%';
    delete from pruefung where titel like 'P94%';
    delete from stoff_seite where thema_id like 'mathematik/p94-%';
    delete from thema_info where thema_id like 'mathematik/p94-%';
    delete from stoff_thema where fach = 'mathematik' and slug like 'p94-%';
    delete from klasse where name like 'p94-%';
    delete from rate_limit`);
}
function zurueck() {
  for (const z of vorher) {
    const [n, t, l] = z.split(':');
    sql(`update "user" set tester = ${t === 't'}, lernen_zeigen = ${l === 't'} where username = '${n}'`);
  }
}
const seite = (thema, slug, titel, nr) =>
  `insert into stoff_seite (thema_id, slug, titel, sichtbar, reihenfolge, bloecke) values ('${thema}', '${slug}', '${titel}', true, ${nr}, jsonb_build_array(jsonb_build_object('id','b${nr}','typ','text','md','${titel}: Text')))`;

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    for (const s of ['pruefungskalender', 'wer_lernt_was'])
      sql(`insert into funktion_schalter (schluessel, stufe) values ('${s}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    sql(`update "user" set tester = true, lernen_zeigen = true where username = 'schueler.a'; update "user" set tester = false, lernen_zeigen = true where username = 'schueler.c'`);
    const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p94-Lerngruppe', '2026/27', 'P94T-ESTG', 'gruppe', '${A}') returning id`).split('\n')[0]);
    const G2 = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p94-Geheimgruppe', '2026/27', 'P94T-GEHM', 'gruppe', '${C}') returning id`).split('\n')[0]);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${A}', 'gruppen_admin'), (${G}, '${C}', 'schueler'), (${G2}, '${C}', 'gruppen_admin')`);
    // Lernstoff der Gruppe (zwei Seiten) und Lernstoff einer anderen Gruppe, in der nur schueler.c ist
    sql(`insert into stoff_thema (fach, slug, titel, datum, sichtbar, erstellt_von) values ('mathematik', 'p94-brueche', 'P94 Brüche', '2026-09-01', true, '${A}'), ('mathematik', 'p94-geheim', 'P94 Geheimthema', '2026-09-01', true, '${C}')`);
    sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${A}', ${G}, true), ('${GEHEIM}', '${C}', ${G2}, true)`);
    sql(`${seite(THEMA, 'p94-teil-1', 'P94 Teil 1', 1)}; ${seite(THEMA, 'p94-teil-2', 'P94 Teil 2', 2)}; ${seite(GEHEIM, 'p94-g-1', 'P94 Geheim 1', 1)}`);

    console.log('1 Schalter: Tester sehen den Kalender, sonst bleibt die Seite wie bisher');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);
    // der Server merkt sich die Schalter bis zu 30 Sekunden
    pruef(await warte(async () => { await a.goto(B + `/gruppen/${G}`); return (await a.locator('[data-test=pruefungskalender]').count()) === 1; }, 40000), 'schueler.a (Tester): Prüfungskalender oben');
    pruef((await a.locator('[data-test=wer-lernt-was]').count()) === 1, 'schueler.a: Abschnitt „Wer lernt was“');
    pruef((await a.locator('[data-test=pruefungskalender] [data-beta]').count()) >= 1, 'Kalender mit Beta-Abzeichen');
    await c.goto(B + `/gruppen/${G}`);
    const cText = await text(c);
    pruef((await c.locator('[data-test=pruefungskalender]').count()) === 0 && cText.includes('Nächste Prüfung'), 'schueler.c (kein Tester): „Nächste Prüfung“ wie bisher, kein Kalender');
    pruef((await c.locator('[data-test=wer-lernt-was]').count()) === 0, 'schueler.c: kein „Wer lernt was“');
    await c.click('#pruefung-eintragen summary');
    await c.selectOption('#gp-fach', 'mathematik');
    pruef((await c.locator('[data-test=pruefung-themen]').count()) === 0, 'schueler.c: beim Eintragen keine Themen-Wahl');
    await c.goto(B + '/konto/daten');
    pruef((await c.locator('#lernen-zeigen').count()) === 0, 'schueler.c: im Konto kein Schalter „Was ich lerne“');
    sql(`update "user" set tester = true where username = 'schueler.c'`);

    console.log('2 Prüfung mit Lernstoff der Gruppe eintragen → Countdown, Monat, Mein Lernplan');
    await a.goto(B + `/gruppen/${G}`);
    pruef((await text(a, '[data-test=countdown]')).includes('Gerade steht keine Prüfung an'), 'ohne Prüfung: „Gerade steht keine Prüfung an.“');
    await a.click('#pruefung-eintragen summary');
    await a.selectOption('#gp-fach', 'mathematik');
    await a.waitForSelector('[data-test=pruefung-themen]');
    const wahl = await text(a, '[data-test=pruefung-themen]');
    pruef(wahl.includes('P94 Brüche') && wahl.includes('Lernstoff der Gruppe'), 'Themen-Wahl zeigt den Lernstoff der Gruppe');
    pruef(!wahl.includes('P94 Geheimthema'), 'Lernstoff einer anderen Gruppe nicht in der Wahl');
    await a.selectOption('#gp-art', 'Test');
    await a.fill('#gp-titel', 'P94 Bruchtest');
    await a.fill('#gp-datum', IN5);
    await a.locator('[data-test=pruefung-themen] input[value="p94-brueche"]').check();
    // dazu ein fremdes Thema (Lernstoff der anderen Gruppe) untergeschoben – der Server muss es verwerfen
    await a.evaluate(() => { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'themen'; i.value = 'p94-geheim'; document.querySelector('#pruefung-eintragen form').appendChild(i); });
    await a.locator('#pruefung-eintragen button[type=submit]').click();
    pruef(await warte(() => sql(`select count(*) from pruefung where titel = 'P94 Bruchtest'`) === '1', 15000), 'Prüfung gespeichert');
    const P = sql(`select id from pruefung where titel = 'P94 Bruchtest'`);
    pruef(sql(`select themen::text from pruefung where id = ${P}`) === '["p94-brueche"]', `pruefung.themen = nur der Lernstoff der Gruppe, fremdes Thema verworfen (${sql(`select themen::text from pruefung where id = ${P}`)})`);
    await a.goto(B + `/gruppen/${G}`);
    const cd = await text(a, '[data-test=countdown]');
    pruef(cd.includes('noch 5 Tage') && cd.includes('P94 Bruchtest'), `Countdown „noch 5 Tage“ bis P94 Bruchtest (${cd.slice(0, 80)})`);
    pruef((await a.locator(`.kalender-tag.pruefung a[data-datum="${IN5}"]`).count()) === 1, `Monatsblatt markiert den ${IN5}`);
    const lp = a.locator(`[data-pruefung="${P}"] [data-test=lernplan]`);
    await a.waitForSelector(`[data-pruefung="${P}"] [data-test=lernplan-stand]`);
    pruef((await lp.innerText()).includes('0/2 abgehakt'), 'Mein Lernplan: 0/2 abgehakt');
    pruef((await text(a, `[data-pruefung="${P}"] [data-test=lernplan-heute]`)).includes('P94 Teil 1'), 'Heute dran: P94 Teil 1');

    console.log('3 Abhaken auf der Prüfungsseite → Fortschritt in der Gruppe (pro Person)');
    await a.goto(B + `/pruefungen/${P}`);
    await a.locator('.prep-liste input[type=checkbox]').first().check();
    await a.goto(B + `/gruppen/${G}`);
    pruef(await warte(async () => (await text(a, `[data-pruefung="${P}"] [data-test=lernplan-stand]`)).includes('1/2'), 10000), 'schueler.a: 1/2 abgehakt');
    pruef((await text(a, `[data-pruefung="${P}"] [data-test=lernplan-heute]`)).includes('P94 Teil 2'), 'schueler.a: Heute dran: P94 Teil 2');
    await c.goto(B + `/gruppen/${G}`);
    await c.waitForSelector(`[data-pruefung="${P}"] [data-test=lernplan-stand]`);
    pruef((await text(c, `[data-pruefung="${P}"] [data-test=lernplan-stand]`)).includes('0/2'), 'schueler.c: eigene Häkchen (0/2)');

    console.log('4 Wer lernt was');
    await c.goto(B + `/${THEMA}/p94-teil-1`);
    await c.goto(B + `/${GEHEIM}/p94-g-1`);
    pruef(Number(sql(`select count(*) from seitenaufruf where user_id = '${C}' and thema_id like 'mathematik/p94-%'`)) >= 2, 'Seitenaufrufe von schueler.c gespeichert');
    sql(`insert into seitenaufruf (user_id, thema_id, erstellt_am) values ('${A}', '${THEMA}/p94-teil-2', now() - interval '2 days'), ('${A}', '${THEMA}/p94-teil-1', now() - interval '9 days')`);
    const set = sql(`insert into uebungsset (user_id, titel, fach, themen, status) values ('${C}', 'P94 Set', 'mathematik', '["${GEHEIM}", "${THEMA}"]', 'fertig') returning id`).split('\n')[0];
    sql(`insert into uebungs_versuch (set_id, user_id, modus, richtig, gesamt) values (${set}, '${C}', 'ueben', 7, 9)`);
    await a.goto(B + `/gruppen/${G}`);
    const wer = await text(a, '[data-test=wer-lernt-was]');
    const zeileC = await text(a, `[data-test=wer-lernt-was] [data-person="${C}"]`);
    const zeileA = await text(a, `[data-test=wer-lernt-was] [data-person="${A}"]`);
    pruef(zeileC.includes('Carla') && zeileC.includes('P94 Brüche') && zeileC.includes('heute'), `schueler.c mit Thema und „heute“ (${zeileC})`);
    pruef(!wer.includes('P94 Geheim'), 'Thema aus der anderen Gruppe von schueler.c erscheint nicht');
    pruef(!wer.includes('7/9') && !wer.includes('7 von 9') && !/\d+ ?%/.test(wer), 'keine Punkte oder Ergebnisse');
    pruef(zeileA.includes('P94 Brüche') && zeileA.includes('vor 2 Tagen') && zeileA.includes('(du)'), `eigener Eintrag „vor 2 Tagen“ (${zeileA})`);
    pruef((await a.locator(`[data-test=wer-lernt-was] [data-person="${C}"] [data-thema]`).count()) <= 3, 'höchstens 3 Themen pro Person');
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await admin.goto(B + `/gruppen/${G}`);
    pruef((await admin.locator('[data-test=wer-lernt-was]').count()) === 0, 'Admin (kein Mitglied): kein „Wer lernt was“');

    console.log('5 Konto: „In meinen Gruppen zeigen, was ich lerne“ ausschalten');
    await c.goto(B + '/konto/daten');
    const haken = c.locator('#lernen-zeigen-haken');
    pruef((await haken.count()) === 1 && (await haken.isChecked()), 'Schalter da und an (Vorgabe)');
    await haken.uncheck();
    pruef(await warte(() => sql(`select lernen_zeigen from "user" where id = '${C}'`) === 'f', 10000), 'user.lernen_zeigen = false');
    await a.goto(B + `/gruppen/${G}`);
    pruef((await a.locator(`[data-test=wer-lernt-was] [data-person="${C}"]`).count()) === 0, 'schueler.c erscheint nicht mehr');
    pruef((await a.locator(`[data-test=wer-lernt-was] [data-person="${A}"]`).count()) === 1, 'schueler.a weiter da');
    await c.goto(B + '/konto/daten');
    await c.locator('#lernen-zeigen-haken').check();
    pruef(await warte(() => sql(`select lernen_zeigen from "user" where id = '${C}'`) === 't', 10000), 'wieder an');

    for (const p of seiten) pruef(p.__fehler.length === 0, `keine Fehler im Browser (${p.__fehler.slice(0, 2).join(' | ')})`);
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
  } finally {
    await b.close();
    aufraeumen();
    zurueck();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

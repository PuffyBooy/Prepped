// p212 – Mit der Klasse teilen (Schalter „klasse_teilen“, lib/klasse-teilen.ts, app/hochladen/meins, app/admin/schueler-stoff)
// Daten per SQL: zwei private Themen von schueler.a (Klasse 9a) in Mathematik, je mit einer fertigen Seite.
// Die Schalter selbst_bauen, klasse_teilen und fehler_melden stehen in den Grunddaten auf „tester“ – schueler.a und
// schueler.c werden für den Test Tester (danach wie vorher). schueler.c (sonst 8c) kommt für Schritt 2/3 in die 9a.
// 1 schueler.a: „Mein Stoff“ → „Mit der Klasse teilen“, Haken „auf eigene Verantwortung“ nötig → geteilt
//   (thema_info: privat = false, klasse_id = 9a, selbst_geteilt_am gesetzt)
// 2 schueler.c außerhalb der 9a: 404; in der 9a: Seite geht auf, Hinweis „selbst geteilt“
// 3 schueler.c meldet „unpassend“ → sofort zurückgezogen (privat, ohne Klasse, selbst_geteilt_am = null)
// 4 schueler.a teilt p212-b und zieht es selbst zurück („Nicht mehr teilen“)
// 5 schueler.a teilt p212-b wieder; Admin sieht es unter „Selbst mit der Klasse geteilt“ und zieht es zurück
// 6 mind14 = null: Hinweis „ab 14“ statt Knopf
// 7 keine Fehler in der Konsole
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const SHOTS = path.join(__dirname, 'shots');
const S = 'oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc'; // schueler.a (Klasse 9a)
const C = sql(`select id from "user" where username = 'schueler.c'`); // schueler.c (Klasse 8c)
const K9A = sql(`select id from klasse where name = '9a' and art = 'klasse' limit 1`);
const THEMEN = { 'p212-a': 'Gleichungen p212', 'p212-b': 'Funktionen p212' };
const zustand = (slug) => sql(`select privat, coalesce(klasse_id::text, '-'), (selbst_geteilt_am is not null) from thema_info where thema_id = 'mathematik/${slug}'`);
const status = async (p, url) => (await p.goto(B + url)).status();

function aufraeumen() {
  sql(`delete from meldung where thema_id like 'mathematik/p212-%';
       delete from stoff_seite where thema_id like 'mathematik/p212-%';
       delete from thema_info where thema_id like 'mathematik/p212-%';
       delete from stoff_thema where fach = 'mathematik' and slug like 'p212-%';
       delete from klassen_mitglied where klasse_id = ${K9A} and user_id = '${C}'`);
}

function anlegen() {
  const datum = sql(`select to_char(current_date + 30, 'YYYY-MM-DD')`);
  for (const [slug, titel] of Object.entries(THEMEN)) {
    sql(`insert into stoff_thema (fach, slug, titel, datum, sichtbar, erstellt_von) values ('mathematik', '${slug}', '${titel}', '${datum}', true, '${S}');
         insert into stoff_seite (thema_id, slug, titel, sichtbar, bloecke, erstellt_von) values ('mathematik/${slug}', 'zusammenfassung', 'Zusammenfassung', true, '[{"id": "p212", "typ": "text", "md": "P212 Inhalt"}]', '${S}');
         insert into thema_info (thema_id, besitzer_id, privat, ki) values ('mathematik/${slug}', '${S}', true, true)`);
  }
}

async function login(b, n, pw, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', ...opt });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  return p;
}

/** Auf „Mein Stoff“ ein Thema mit der Klasse teilen (Panel, Haken, Bestätigen) */
async function teilen(p, slug, pruefen = false) {
  await p.goto(B + '/hochladen/meins');
  const li = p.locator(`li[data-thema="mathematik/${slug}"]`);
  await li.locator('[data-aktion="klasse-teilen"]').click();
  const panel = p.locator('[data-test="teilen-panel"]');
  await panel.waitFor({ timeout: 10000 });
  const okKnopf = panel.locator('[data-aktion="klasse-teilen-ok"]');
  if (pruefen) {
    pruef(await okKnopf.isDisabled(), 'Teilen-Knopf gesperrt ohne Haken');
    await p.screenshot({ path: path.join(SHOTS, 'p212-teilen.png'), fullPage: true });
  }
  await panel.locator('input[name="verantwortung"]').check();
  if (pruefen) pruef(await okKnopf.isEnabled(), 'mit Haken: Teilen-Knopf frei');
  await okKnopf.click();
  await li.locator('[data-test="mit-klasse-geteilt"]').waitFor({ timeout: 15000 }).catch(() => {});
  return li;
}

/** Formular „Fehler melden“ ausfüllen und abschicken (wie p90) */
async function melden(p, grund) {
  await p.locator('.fehler-melden-knopf').click();
  const f = p.locator('.fehler-melden-fenster');
  await f.locator(`input[name=grund][value=${grund}]`).check();
  await f.locator('button[type=submit]').click();
  await f.locator('.meldung.ok').waitFor({ timeout: 15000 });
}

(async () => {
  aufraeumen();
  const vorher = sql(`select username || '|' || tester || '|' || coalesce(mind14::text, '') from "user" where username in ('schueler.a', 'schueler.c')`).split('\n');
  const stufeVorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'klasse_teilen'), '')`);
  anlegen();
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const fehler = [];
  try {
    sql(`update "user" set tester = true where username in ('schueler.a', 'schueler.c')`);
    sql(`update "user" set mind14 = true where username in ('schueler.a', 'schueler.c')`);
    for (const k of ['selbst_bauen', 'klasse_teilen', 'fehler_melden'])
      sql(`insert into funktion_schalter (schluessel, stufe) values ('${k}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);

    console.log('1 schueler.a teilt p212-a mit der 9a');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    a.on('pageerror', (e) => fehler.push(String(e)));
    await a.goto(B + '/hochladen/meins');
    pruef(await a.locator('li[data-thema="mathematik/p212-a"] [data-aktion="klasse-teilen"]').count() === 1, 'Knopf „Mit der Klasse teilen“ bei p212-a');
    const li = await teilen(a, 'p212-a', true);
    await a.reload();
    pruef(await li.locator('[data-test="mit-klasse-geteilt"]').count() >= 1, 'nach dem Neuladen: „Mit der Klasse geteilt“');
    await a.screenshot({ path: path.join(SHOTS, 'p212-meins.png'), fullPage: true });
    let z = zustand('p212-a');
    pruef(z === `f|${K9A}|t`, `thema_info: nicht privat, Klasse 9a, selbst_geteilt_am gesetzt (${z})`);

    console.log('2 Sichtbarkeit');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    c.on('pageerror', (e) => fehler.push(String(e)));
    pruef((await status(c, '/mathematik/p212-a')) === 404, 'schueler.c (8c) sieht das Thema nicht (404)');
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${K9A}, '${C}', 'schueler') on conflict do nothing`);
    pruef((await status(c, '/mathematik/p212-a')) === 200, 'schueler.c in der 9a: Thema geht auf');
    let hinweis = await c.locator('[data-test="selbst-geteilt-hinweis"]').count();
    pruef((await status(c, '/mathematik/p212-a/zusammenfassung')) === 200, 'schueler.c in der 9a: Lernseite geht auf');
    hinweis += await c.locator('[data-test="selbst-geteilt-hinweis"]').count();
    pruef(hinweis >= 1, 'Hinweis „von einer Schülerin/einem Schüler selbst geteilt“');
    await c.screenshot({ path: path.join(SHOTS, 'p212-lernseite.png'), fullPage: true });

    console.log('3 Meldung „unpassend“ zieht zurück');
    await melden(c, 'unpassend');
    z = zustand('p212-a');
    pruef(z === 't|-|f', `thema_info: wieder privat, ohne Klasse, selbst_geteilt_am = null (${z})`);
    pruef(sql(`select count(*) from meldung where thema_id = 'mathematik/p212-a' and grund = 'unpassend'`) === '1', 'Meldung gespeichert');
    pruef((await status(c, '/mathematik/p212-a')) === 404, 'schueler.c sieht das Thema nicht mehr');

    console.log('4 schueler.a teilt p212-b und zieht selbst zurück');
    const lb = await teilen(a, 'p212-b');
    z = zustand('p212-b');
    pruef(z === `f|${K9A}|t`, `p212-b geteilt (${z})`);
    await a.reload();
    await lb.locator('[data-aktion="nicht-mehr-teilen"]').click();
    await a.waitForFunction(() => !document.querySelector('li[data-thema="mathematik/p212-b"] [data-test="mit-klasse-geteilt"]'), null, { timeout: 15000 }).catch(() => {});
    z = zustand('p212-b');
    pruef(z === 't|-|f', `„Nicht mehr teilen“: wieder privat (${z})`);

    console.log('5 Admin zieht zurück');
    await teilen(a, 'p212-b');
    pruef(zustand('p212-b') === `f|${K9A}|t`, 'p212-b wieder geteilt');
    const ad = await login(b, 'admin', 'testtest1234');
    ad.on('pageerror', (e) => fehler.push(String(e)));
    await ad.goto(B + '/admin/schueler-stoff');
    const art = ad.locator('section[data-test="selbst-geteilt"] article[data-geteilt="mathematik/p212-b"]');
    pruef(await art.count() === 1, 'Admin: Eintrag unter „Selbst mit der Klasse geteilt“');
    const text = (await art.count()) ? await art.innerText() : '';
    pruef(text.includes('Funktionen p212') && text.includes('@schueler.a') && text.includes('9a'), `Eintrag: Titel, @schueler.a, Klasse 9a`);
    await ad.screenshot({ path: path.join(SHOTS, 'p212-admin.png'), fullPage: true });
    await art.locator('[data-aktion="geteilt-zurueckziehen"]').click();
    await ad.waitForFunction(() => !document.querySelector('article[data-geteilt="mathematik/p212-b"]'), null, { timeout: 15000 }).catch(() => {});
    z = zustand('p212-b');
    pruef(z === 't|-|f', `Admin „Zurückziehen“: wieder privat (${z})`);
    pruef(await ad.locator('[data-test="selbst-geteilt-leer"]').count() === 1, 'Admin: „Gerade nichts selbst geteilt.“');
    pruef(await ad.locator('article[data-eintrag]').filter({ hasText: 'Funktionen p212' }).count() >= 1, 'Thema steht wieder oben in der Liste (dort löschen)');

    console.log('6 unter 14 / ohne Angabe');
    sql(`update "user" set mind14 = null where id = '${S}'`);
    await a.goto(B + '/hochladen/meins');
    pruef(await a.locator('[data-test="teilen-unter14"]').count() >= 1, 'Hinweis „ab 14“');
    pruef(await a.locator('[data-aktion="klasse-teilen"]').count() === 0, 'kein Knopf „Mit der Klasse teilen“');

    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    aufraeumen();
    for (const z of vorher) {
      const [n, t, m] = z.split('|');
      sql(`update "user" set tester = ${t === 't' || t === 'true'}, mind14 = ${m === '' ? 'null' : m === 'true' || m === 't'} where username = '${n}'`);
    }
    sql(`insert into funktion_schalter (schluessel, stufe) values ('klasse_teilen', '${stufeVorher || 'tester'}') on conflict (schluessel) do update set stufe = excluded.stufe, schule_id = null`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

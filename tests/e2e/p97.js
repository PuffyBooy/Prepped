// Etappe 5 · Baukasten für Schüler (Schalter „baukasten_schueler“, lib/baukasten-schueler.ts, app/baukasten/[seite],
// Knopf „✎ Bearbeiten“ auf der Lernseite app/[fach]/[thema]/[bereich]):
// Gruppen-Lernstoff (thema_info.klasse_id = Gruppe, besitzer = p97.hoch) per SQL, drei eigene Tester-Personen:
//   p97.hoch (Mitglied, hat hochgeladen), p97.admin (Gruppen-Admin), p97.mit (Mitglied)
// 1 Lernseite: p97.hoch und p97.admin sehen „✎ Bearbeiten“, p97.mit nicht
// 2 p97.hoch im Baukasten: ohne „Veröffentlichen“ und „Alter Editor“, Beta-Abzeichen, „←“ zur Lernseite;
//   Vorlage einsetzen → gespeichert mit aktualisiert_von = p97.hoch, alte Fassung als Version von p97.hoch;
//   Versionen → „Zurückholen“ → Seite wie vorher
// 3 Gruppen-Admin: freigegebene Seite ja, Entwurf (unsichtbare Seite) nein (404); hochladende Person: Entwurf ja
// 4 p97.mit: kein Baukasten (→ Start); Lehrerin (nicht in der Gruppe): 404; anderer Stoff für p97.hoch: kein Baukasten
// 5 KI: unter 14 ohne Eltern-OK → keine KI im Baukasten (kein „frag rechts die KI“)
// 6 Schalter für die Person aus (kein Tester mehr) → kein Knopf, kein Baukasten
// Am Ende: Personen, Gruppe, Thema, Seiten und Versionen weg.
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
  // Puck lädt beim Start https://cdn.puck.run/editor/inter.css – die CSP blockt das (gewollt, Schriften kommen von uns);
  // das abgelehnte Laden kommt manchmal als nacktes „Event“ an. Das ist kein Fehler des Baukastens.
  p.on('pageerror', (e) => { if (String(e) === 'Event' && p.url().includes('/baukasten/')) return; p.__fehler.push(String(e) + ' @ ' + p.url()); });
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
/** warten, bis der Baukasten „Gespeichert“ zeigt */
async function gespeichert(p, ms = 15000) {
  await p.waitForFunction(() => document.querySelector('[data-speichern]')?.getAttribute('data-speichern') === 'gespeichert', null, { timeout: ms }).catch(() => {});
  return p.locator('[data-speichern]').getAttribute('data-speichern');
}

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = ['p97.hoch', 'p97.admin', 'p97.mit'];
const THEMA = 'mathematik/p97-gruppe';
const LERNSEITE = `/${THEMA}/p97-stoff`;
const START = [{ id: 'p97-text', typ: 'text', md: 'P97 Inhalt aus dem Upload' }];
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const json = (id) => sql(`select bloecke::text from stoff_seite where id = ${id}`);

function aufraeumen() {
  sql(`delete from stoff_seite_version where seite_id in (select id from stoff_seite where slug like 'p97-%');
    delete from seitenaufruf where thema_id like '%/p97-%';
    delete from stoff_seite where slug like 'p97-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p97-gruppe';
    delete from klasse where name = 'p97-Lerngruppe';
    delete from "user" where username like 'p97.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Stufe des Schalters „baukasten_schueler“ über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator('select[name="stufe-baukasten_schueler"]');
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator('tr[data-schalter="baukasten_schueler"] .meldung.ok').waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator('select[name="stufe-baukasten_schueler"]').selectOption(wert);
  await admin.locator('tr[data-schalter="baukasten_schueler"] .meldung.ok').waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

(async () => {
  aufraeumen();
  // Personen: Kopie der Grunddaten-Zeile von schueler.a (Schule, Passwort), als Tester, mindestens 14, Tour gesehen
  for (const n of PERSONEN) {
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${n.replace('.', '_')}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P97', '${n.split('.')[1]}', haupt_schule_id, true, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${n.replace('.', '_')}-acc', '${n.replace('.', '_')}-id', 'credential', '${n.replace('.', '_')}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const HOCH = uid('p97.hoch'), ADMIN = uid('p97.admin'), MIT = uid('p97.mit');
  // Etappe 15 (Schalter baukasten_modi): Tester-Schüler starten sonst in „Einfach“ (ohne Vorlagen/Versionen) – hier Profi
  sql(`update "user" set baukasten_modus = 'profi' where username like 'p97.%'`);
  // KI-Einwilligung (Fassung 2026-12-03), sonst wäre die KI schon vor dem Entzug der Eltern-Zustimmung aus (Teil 5)
  sql(`insert into ki_einwilligung (user_id, version) values ('${HOCH}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p97-Lerngruppe', '2026/27', 'P97T-ESTG', 'gruppe', '${ADMIN}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${ADMIN}', 'gruppen_admin'), (${G}, '${HOCH}', 'schueler'), (${G}, '${MIT}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p97-gruppe', 'P97 Gruppenstoff', '2026-12-01', '', true, '${HOCH}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${HOCH}', ${G}, true)`);
  const seite = (slug, titel, sichtbar, thema = THEMA) =>
    sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
      values ('${thema}', '${slug}', '${titel}', '', '', '${JSON.stringify(START)}'::jsonb, ${sichtbar}, 10, '${HOCH}', '${HOCH}') returning id`).split('\n')[0];
  const S1 = seite('p97-stoff', 'P97 Stoff', true);
  const S2 = seite('p97-entwurf', 'P97 Entwurf', false);
  // Seite in anderem Stoff (kein Gruppen-Lernstoff, unsichtbar): bleibt nur für Lehrkräfte/Admin
  const S3 = seite('p97-fremd', 'P97 Fremd', false, 'mathematik/lineare-funktionen');

  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'tester');

    console.log('1 Lernseite: Knopf „✎ Bearbeiten“ nur für hochladende Person und Gruppen-Admin');
    const hoch = await login(b, 'p97.hoch', PW);
    const gadmin = await login(b, 'p97.admin', PW);
    const mit = await login(b, 'p97.mit', PW);
    seiten.push(hoch, gadmin, mit);
    const knopf = (p) => p.locator(`a[href="/baukasten/${S1}"]`);
    await hoch.goto(B + LERNSEITE);
    pruef((await hoch.locator('main').innerText()).includes('P97 Inhalt aus dem Upload'), 'p97.hoch sieht die Lernseite der Gruppe');
    pruef((await knopf(hoch).count()) === 1 && (await knopf(hoch).innerText()).includes('Seite nachbessern'), 'p97.hoch (hat hochgeladen): „Seite nachbessern“');
    pruef((await knopf(hoch).locator('[data-beta]').count()) === 1, 'Knopf mit Beta-Abzeichen');
    await gadmin.goto(B + LERNSEITE);
    pruef((await knopf(gadmin).count()) === 1, 'p97.admin (Gruppen-Admin): „✎ Bearbeiten“');
    await mit.goto(B + LERNSEITE);
    pruef((await mit.locator('main').innerText()).includes('P97 Inhalt aus dem Upload') && (await knopf(mit).count()) === 0, 'p97.mit (Mitglied): Lernseite ja, Knopf nein');

    console.log('2 p97.hoch im Baukasten: speichern, Versionen');
    await knopf(hoch).click();
    await hoch.waitForURL(B + '/baukasten/' + S1, { timeout: 15000 });
    await hoch.waitForSelector('.bkx-blatt .bk-seite', { timeout: 60000 });
    pruef((await hoch.locator('.bkx-blatt').innerText()).includes('P97 Inhalt aus dem Upload'), 'Baukasten zeigt die Seite');
    const leiste = hoch.locator('.bkx-leiste');
    pruef((await leiste.getByRole('button', { name: /Veröffentlichen|Verstecken/ }).count()) === 0, 'kein „Veröffentlichen/Verstecken“');
    pruef((await leiste.getByRole('link', { name: 'Alter Editor' }).count()) === 0, 'kein „Alter Editor“');
    pruef((await leiste.locator('[data-beta]').count()) === 1, 'Beta-Abzeichen in der Leiste');
    pruef((await leiste.getByRole('link', { name: 'Zurück zur Lernseite' }).getAttribute('href')) === LERNSEITE, '„←“ führt zur Lernseite');
    const vorher = json(S1);
    await hoch.getByRole('tab', { name: 'Vorlagen' }).click();
    await hoch.locator('.bkx-vorlagen li', { hasText: 'Begriffe als Karten' }).getByRole('button', { name: 'Einsetzen' }).click();
    await hoch.waitForTimeout(1800);
    await gespeichert(hoch);
    pruef(json(S1) !== vorher && json(S1).includes('raster'), 'Vorlage eingesetzt und gespeichert');
    pruef(sql(`select aktualisiert_von from stoff_seite where id = ${S1}`) === HOCH, 'aktualisiert_von = p97.hoch');
    pruef(sql(`select count(*) from stoff_seite_version where seite_id = ${S1} and von = '${HOCH}' and bloecke::text like '%P97 Inhalt%'`) === '1', 'alte Fassung als Version von p97.hoch');
    await hoch.getByRole('button', { name: 'Verlauf' }).click();
    await hoch.waitForSelector('.bkx-versionen li', { timeout: 10000 });
    await hoch.locator('.bkx-versionen li').last().getByRole('button', { name: 'Zurückholen' }).click();
    await hoch.waitForTimeout(800);
    await gespeichert(hoch);
    await hoch.waitForTimeout(1500);
    pruef(!json(S1).includes('raster') && json(S1).includes('P97 Inhalt aus dem Upload'), 'Version zurückgeholt: Seite wie vorher');
    pruef(Number(sql(`select count(*) from stoff_seite_version where seite_id = ${S1} and von = '${HOCH}'`)) >= 2, 'die Fassung mit der Vorlage liegt jetzt in den Versionen');

    console.log('3 Gruppen-Admin: freigegebene Seite ja, Entwurf nein; hochladende Person: Entwurf ja');
    await gadmin.goto(B + '/baukasten/' + S1);
    pruef(await warte(async () => (await gadmin.locator('.bkx-voll').count()) === 1, 60000), 'p97.admin: Baukasten der freigegebenen Seite');
    { const r = await gadmin.request.get(B + '/baukasten/' + S2); pruef(!new URL(r.url()).pathname.startsWith('/baukasten') || r.status() === 404, 'p97.admin: Entwurf → kein Baukasten'); }
    await hoch.goto(B + '/baukasten/' + S2);
    pruef(await warte(async () => (await hoch.locator('.bkx-voll').count()) === 1, 60000), 'p97.hoch: eigener Entwurf geht');

    console.log('4 Andere: kein Baukasten');
    await mit.goto(B + '/baukasten/' + S1);
    pruef(!mit.url().includes('/baukasten') && (await mit.locator('.bkx-voll').count()) === 0, 'p97.mit → ' + new URL(mit.url()).pathname);
    pruef(!(await (await mit.request.get(B + '/baukasten/' + S1)).text()).includes('bkx-voll'), 'p97.mit: auch per Anfrage nicht');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    pruef((await l.request.get(B + '/baukasten/' + S1)).status() === 404, 'Lehrerin (nicht in der Gruppe): 404');
    await hoch.goto(B + '/baukasten/' + S3);
    pruef(!hoch.url().includes('/baukasten') && (await hoch.locator('.bkx-voll').count()) === 0, 'p97.hoch: anderer Stoff bleibt gesperrt');

    console.log('5 KI nur mit Eltern-OK');
    const eltern = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'eltern_zustimmung'), 'fertig')`); // ohne Zeile: Vorgabe „fertig“
    await hoch.goto(B + '/baukasten/' + S1);
    await hoch.waitForSelector('.bkx-neu', { timeout: 60000 });
    const kiVorher = (await hoch.locator('.bkx-neu').getAttribute('data-ki')) === 'ja';
    sql(`update "user" set mind14 = false, eltern_ok_am = null where id = '${HOCH}'`);
    if (eltern === 'aus') console.log('  (Schalter eltern_zustimmung aus – Prüfung übersprungen)');
    else {
      await hoch.reload();
      await hoch.waitForSelector('.bkx-neu', { timeout: 60000 });
      pruef((await hoch.locator('.bkx-neu').getAttribute('data-ki')) !== 'ja', `unter 14 ohne Eltern-OK: keine KI (vorher ${kiVorher ? 'mit' : 'ohne'} KI)`);
    }
    sql(`update "user" set mind14 = true where id = '${HOCH}'`);

    console.log('6 Schalter aus (p97.hoch kein Tester mehr): wie bisher');
    sql(`update "user" set tester = false where id = '${HOCH}'`);
    await hoch.goto(B + LERNSEITE);
    pruef((await knopf(hoch).count()) === 0, 'kein „✎ Bearbeiten“');
    await hoch.goto(B + '/baukasten/' + S1);
    pruef(!hoch.url().includes('/baukasten') && (await hoch.locator('.bkx-voll').count()) === 0, 'kein Baukasten → ' + new URL(hoch.url()).pathname);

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

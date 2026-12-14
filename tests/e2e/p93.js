// Etappe 5 · Teilen (Schalter „teilen“, lib/teilen.ts, lib/zugang.ts, app/gruppen/[id]/Teilen.tsx, app/gruppen/TeilenKnoepfe.tsx,
// app/gruppen/teilen-aktionen.ts, app/gruppen/weitergabe/[token]):
// 1 Vor der Freigabe: schueler.c (Mitglied einer Parallelgruppe: gleiche Schule, gleiche Stufe) sieht das Gruppen-Thema nicht
// 2 schueler.a (Gruppen-Admin) sieht „Teilen“ mit „1 Parallelgruppe“ und gibt das Thema frei → thema_info.teilen = parallel
// 3 schueler.c liest das Thema (Seite, Suche, „Von Parallelgruppen geteilt“ mit Herkunftsgruppe), kann aber nichts verwalten;
//   lehrerin (Gruppe derselben Schule, andere Stufe) sieht es nicht – weder direkt noch in der Suche
// 4 Schalter aus für schueler.c (kein Tester mehr) → wie bisher nur die eigene Gruppe
// 5 Gruppe ohne Stufe: Satz „keine Schulstufe“, Freigeben ausgegraut; Stufe wählen → wieder Parallelgruppen
// 6 Freigabe zurücknehmen → schueler.c sieht es nicht mehr
// 7 Weitergabe-Link: nur SHA-256 gespeichert; schueler.c öffnet ihn, sieht Name + Zahl der Themen, legt eine neue Gruppe an
//   (Name/Stufe vorgeschlagen, vorgaenger_id, Schule übernommen, Gruppen-Admin, keine anderen Mitglieder); Thema kopiert
//   (neue id, alle Seiten, Bausteine mit Dateien entfernt, herkunft_thema_id, ki, teilen = gruppe), Protokoll;
//   ein zweites Mal geht nicht
// 8 Schalter aus (lehrerin kein Tester): Weitergabe-Seite → 404, kein „Teilen“
// Testdaten erfunden (alles mit „P93“ / „p93-“). Am Ende: Gruppen, Schule, Themen, Seiten weg; Tester/mind14 wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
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
const warte = async (f, ms = 20000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await pause(500); } return false; };

const NAMEN = ['schueler.a', 'schueler.c', 'lehrerin'];
const A = sql(`select id from "user" where username='schueler.a'`);
const C = sql(`select id from "user" where username='schueler.c'`);
const L = sql(`select id from "user" where username='lehrerin'`);
const THEMA = 'mathematik/p93-brueche';
const TITEL = 'P93 Brüche teilen';

function aufraeumen() {
  sql(`delete from stoff_seite where thema_id like 'mathematik/p93-%';
    delete from thema_info where thema_id like 'mathematik/p93-%';
    delete from stoff_thema where fach = 'mathematik' and slug like 'p93-%';
    delete from klasse where name like '%P93-%';
    delete from schule where slug = 'p93-schule';
    delete from rate_limit`);
}

(async () => {
  aufraeumen();
  // vorher merken, am Ende zurück
  const vorher = sql(`select username || '|' || tester || '|' || coalesce(mind14::text, '') from "user" where username in (${NAMEN.map((n) => `'${n}'`).join(',')})`).split('\n');
  // Schalter auf „nur Tester“ – stand er anders (und war schon im Speicher des Servers), 31 s warten
  const stufeVorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'teilen'), '')`);
  sql(`insert into funktion_schalter (schluessel, stufe) values ('teilen', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  if (stufeVorher !== 'tester') await pause(31000); // ohne Zeile gilt die Vorgabe „fertig“
  sql(`update "user" set tester = true where username in ('schueler.a', 'schueler.c', 'lehrerin')`);
  sql(`update "user" set mind14 = true where username in ('schueler.a', 'schueler.c')`);

  const S = sql(`insert into schule (slug, name, ort, plz, status) values ('p93-schule', 'P93 Gymnasium', 'Teststadt', '1010', 'inoffiziell') returning id`).split('\n')[0];
  const neueGruppe = (name, stufe, code) => Number(sql(`insert into klasse (name, schuljahr, code, art, schule_id, stufe) values ('${name}', '2025/26', '${code}', 'gruppe', ${S}, ${stufe}) returning id`).split('\n')[0]);
  const G1 = neueGruppe('5a P93-Herkunft', 5, 'P93A-AAAA');
  const G2 = neueGruppe('5b P93-Parallel', 5, 'P93B-BBBB');
  const G3 = neueGruppe('6a P93-Andere', 6, 'P93C-CCCC');
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G1}, '${A}', 'gruppen_admin'), (${G2}, '${C}', 'schueler'), (${G3}, '${L}', 'gruppen_admin')`);
  // Gruppen-Thema mit einer sichtbaren Seite und einer versteckten mit einer Datei (die darf nicht mitkopiert werden)
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p93-brueche', '${TITEL}', '2026-11-20', 'P93 Beschreibung', true, '${A}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${A}', ${G1}, true)`);
  const bloecke = JSON.stringify([{ id: 'b1', typ: 'text', md: 'P93 Ein Bruch hat Zähler und Nenner.' }]);
  const mitDatei = JSON.stringify([
    { id: 'c1', typ: 'text', md: 'P93 Entwurf' },
    { id: 'c2', typ: 'abschnitt', titel: 'Fotos', bloecke: [{ id: 'c3', typ: 'bild', materialId: 987654, beschriftung: 'Heft' }, { id: 'c4', typ: 'text', md: 'P93 bleibt' }] },
    { id: 'c5', typ: 'datei', materialId: 987655, titel: 'PDF' },
  ]);
  sql(`insert into stoff_seite (thema_id, slug, titel, sichtbar, reihenfolge, bloecke) values ('${THEMA}', 'p93-stoff', 'P93 Stoff', true, 1, '${bloecke}'), ('${THEMA}', 'p93-entwurf', 'P93 Entwurf', false, 2, '${mitDatei}')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(a, c, l);

    console.log('1 Vor der Freigabe: nur die eigene Gruppe');
    pruef((await c.goto(B + '/' + THEMA)).status() === 404, 'schueler.c (Parallelgruppe): Thema nicht gefunden');
    await c.goto(B + `/gruppen/${G2}`);
    pruef((await c.locator('#von-parallelgruppen').count()) === 0, 'schueler.c: noch kein „Von Parallelgruppen geteilt“');

    console.log('2 Gruppen-Admin gibt frei');
    await a.goto(B + `/gruppen/${G1}`);
    pruef((await a.locator('#teilen-verwalten').count()) === 1, 'schueler.a: Abschnitt „Teilen“');
    pruef((await text(a, '[data-test=teilen-parallel]')).includes('1 Parallelgruppe'), `1 Parallelgruppe (${await text(a, '[data-test=teilen-parallel]')})`);
    pruef((await a.locator('#teilen-verwalten [data-beta]').count()) > 0, 'Beta-Abzeichen');
    await a.locator(`[data-teilen-thema="${THEMA}"] [data-test=thema-teilen]`).click();
    pruef(await warte(() => sql(`select teilen from thema_info where thema_id='${THEMA}'`) === 'parallel'), 'thema_info.teilen = parallel');
    pruef(sql(`select geteilt_von = '${A}' and geteilt_am is not null from thema_info where thema_id='${THEMA}'`) === 't', 'geteilt_von und geteilt_am gesetzt');
    pruef(await warte(async () => (await text(a, `[data-teilen-thema="${THEMA}"]`)).includes('Freigabe zurücknehmen')), 'Knopf heißt jetzt „Freigabe zurücknehmen“');
    pruef(sql(`select count(*) from protokoll where zeit > now() - interval '10 minutes' and text like '%${THEMA}%Parallelgruppen freigegeben%'`) !== '0', 'Protokoll: freigegeben');

    console.log('3 Parallelgruppe liest, andere Stufe nicht');
    const ct = await c.goto(B + '/' + THEMA);
    pruef(ct.status() === 200 && (await text(c)).includes(TITEL), `schueler.c: Thema lesbar (${ct.status()})`);
    const cs = await c.goto(B + `/${THEMA}/p93-stoff`);
    pruef(cs.status() === 200 && (await text(c)).includes('Zähler und Nenner'), `schueler.c: Lernseite lesbar (${cs.status()})`);
    pruef((await c.goto(B + `/${THEMA}/p93-entwurf`)).status() === 404, 'schueler.c: versteckte Seite nicht');
    await c.goto(B + '/suche?q=' + encodeURIComponent(TITEL));
    pruef((await c.locator(`main a[href^="/${THEMA}"]`).count()) > 0, 'schueler.c: in der Suche');
    await c.goto(B + `/gruppen/${G2}`);
    const geteilt = await text(c, '#von-parallelgruppen');
    pruef(geteilt.includes(TITEL) && geteilt.includes('aus 5a P93-Herkunft'), `„Von Parallelgruppen geteilt“ mit Herkunft (${geteilt.slice(0, 120)})`);
    pruef((await c.locator('#teilen-verwalten').count()) === 0, 'schueler.c (kein Admin): kein „Teilen“ verwalten');
    pruef((await c.goto(B + `/gruppen/${G1}`)).status() === 404, 'schueler.c: Herkunftsgruppe selbst bleibt fremd (404)');
    pruef((await c.goto(B + `/gruppen/${G1}/hochladen`)).status() === 404, 'schueler.c: kein Hochladen in der Herkunftsgruppe');
    pruef((await l.goto(B + '/' + THEMA)).status() === 404, 'lehrerin (Stufe 6): Thema nicht gefunden');
    await l.goto(B + '/suche?q=' + encodeURIComponent(TITEL));
    pruef((await l.locator(`main a[href^="/${THEMA}"]`).count()) === 0, 'lehrerin: nicht in der Suche');
    await l.goto(B + `/gruppen/${G3}`);
    pruef((await l.locator('#von-parallelgruppen').count()) === 0, 'lehrerin: nichts „von Parallelgruppen“');

    console.log('4 Schalter aus für schueler.c');
    sql(`update "user" set tester = false where username = 'schueler.c'`);
    pruef((await c.goto(B + '/' + THEMA)).status() === 404, 'kein Tester → Thema nicht gefunden');
    await c.goto(B + `/gruppen/${G2}`);
    pruef((await c.locator('#von-parallelgruppen').count()) === 0, 'kein Tester → kein Abschnitt');
    sql(`update "user" set tester = true where username = 'schueler.c'`);

    console.log('5 Ohne Stufe keine Parallelgruppen');
    sql(`update klasse set stufe = null where id = ${G1}`);
    pruef((await c.goto(B + '/' + THEMA)).status() === 404, 'Herkunft ohne Stufe → schueler.c sieht es nicht');
    await a.goto(B + `/gruppen/${G1}`);
    pruef((await text(a, '[data-test=teilen-grund]')).includes('keine Schulstufe'), 'Satz: „keine Schulstufe“');
    sql(`update thema_info set teilen = 'gruppe' where thema_id = '${THEMA}'`);
    await a.reload();
    pruef(await a.locator(`[data-teilen-thema="${THEMA}"] [data-test=thema-teilen]`).isDisabled(), 'Freigeben ausgegraut');
    await a.selectOption('#teilen-stufe', '5');
    pruef(await warte(() => sql(`select coalesce(stufe::text, '') from klasse where id = ${G1}`) === '5'), 'Stufe 5 gesetzt');
    await a.reload();
    pruef(await a.locator(`[data-teilen-thema="${THEMA}"] [data-test=thema-teilen]`).isEnabled(), 'Freigeben wieder möglich');
    await a.locator(`[data-teilen-thema="${THEMA}"] [data-test=thema-teilen]`).click();
    pruef(await warte(() => sql(`select teilen from thema_info where thema_id='${THEMA}'`) === 'parallel'), 'wieder freigegeben');
    pruef((await c.goto(B + '/' + THEMA)).status() === 200, 'schueler.c sieht es wieder');

    console.log('6 Freigabe zurücknehmen');
    await a.reload();
    await a.locator(`[data-teilen-thema="${THEMA}"] [data-test=thema-teilen]`).click();
    pruef(await warte(() => sql(`select teilen || '|' || coalesce(geteilt_von, '') from thema_info where thema_id='${THEMA}'`) === 'gruppe|'), 'teilen = gruppe, geteilt_von leer');
    pruef((await c.goto(B + '/' + THEMA)).status() === 404, 'schueler.c: wieder nicht gefunden');
    pruef((await a.goto(B + '/' + THEMA)).status() === 200, 'schueler.a (eigene Gruppe): weiterhin lesbar');

    console.log('7 Weitergabe an den nächsten Jahrgang');
    await a.goto(B + `/gruppen/${G1}`);
    await a.click('[data-test=weitergabe-erstellen]');
    await a.waitForSelector('[data-test=weitergabe-link]', { timeout: 15000 });
    const link = await a.inputValue('[data-test=weitergabe-link]');
    const token = link.split('/gruppen/weitergabe/')[1] || '';
    pruef(token.length >= 16, `Link erstellt (${link})`);
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    pruef(sql(`select count(*) from weitergabe where von_klasse_id = ${G1} and token_hash = '${hash}' and gueltig_bis > now() + interval '59 days'`) === '1', 'nur der SHA-256 gespeichert, 60 Tage gültig');
    pruef(sql(`select count(*) from weitergabe where token_hash like '%${token}%'`) === '0', 'Token selbst nicht in der Datenbank');
    pruef(sql(`select count(*) from protokoll where zeit > now() - interval '10 minutes' and text like '%Weitergabe-Link für die Gruppe #${G1}%'`) !== '0', 'Protokoll: Link erstellt');

    await c.goto(B + `/gruppen/weitergabe/${token}`);
    const info = await text(c, '[data-test=weitergabe-info]');
    pruef(info.includes('5a P93-Herkunft') && info.includes('1 Thema'), `Name + Zahl der Themen (${info.slice(0, 100)})`);
    pruef((await c.inputValue('#wg-name')) === '6a P93-Herkunft', `Name vorgeschlagen (${await c.inputValue('#wg-name')})`);
    pruef((await c.locator('#wg-stufe').inputValue()) === '6', 'Stufe + 1 vorgeschlagen');
    await c.fill('#wg-name', '6a P93-Neu');
    await c.click('[data-test=weitergabe-einloesen]');
    // Etappe 8: Gruppen-Links sind /gruppen/<name>-<kurzid>
    await c.waitForURL(/\/gruppen\/6a-p93-neu-[0-9a-z]{6,7}$/, { timeout: 20000 });
    const N = Number(sql(`select id from klasse where kurz_id = '${c.url().split('-').pop().toUpperCase()}'`));
    const k = sql(`select name || '|' || coalesce(vorgaenger_id::text, '') || '|' || coalesce(schule_id::text, '') || '|' || coalesce(stufe::text, '') || '|' || art || '|' || schuljahr from klasse where id = ${N}`);
    const sjStart = new Date().getMonth() >= 8 ? new Date().getFullYear() : new Date().getFullYear() - 1;
    pruef(k === `6a P93-Neu|${G1}|${S}|6|gruppe|${sjStart}/${String((sjStart + 1) % 100).padStart(2, '0')}`, `neue Gruppe (${k})`);
    pruef(sql(`select string_agg(user_id || ':' || rolle, ',') from klassen_mitglied where klasse_id = ${N}`) === `${C}:gruppen_admin`, 'nur schueler.c, als Gruppen-Admin');
    const neuId = sql(`select thema_id from thema_info where klasse_id = ${N}`);
    pruef(/^mathematik\/p93-brueche-\d+$/.test(neuId), `Thema kopiert mit neuer id (${neuId})`);
    const ti = sql(`select coalesce(herkunft_thema_id, '') || '|' || ki || '|' || teilen || '|' || coalesce(besitzer_id, '') from thema_info where thema_id = '${neuId}'`);
    pruef(ti === `${THEMA}|true|gruppe|${C}`, `thema_info: herkunft, ki, teilen = gruppe, besitzer (${ti})`);
    const st = sql(`select titel || '|' || sichtbar from stoff_thema where fach || '/' || slug = '${neuId}'`);
    pruef(st === `${TITEL}|true`, `stoff_thema kopiert (${st})`);
    pruef(sql(`select count(*) from stoff_seite where thema_id = '${neuId}'`) === '2', 'beide Seiten kopiert');
    pruef(sql(`select count(*) from stoff_seite where thema_id = '${neuId}' and bloecke::text like '%materialId%'`) === '0', 'Bausteine mit Dateien entfernt');
    pruef(sql(`select count(*) from stoff_seite where thema_id = '${neuId}' and slug = 'p93-entwurf' and bloecke::text like '%P93 bleibt%'`) === '1', 'übrige Bausteine (auch im Abschnitt) bleiben');
    pruef(sql(`select count(*) from stoff_seite where thema_id = '${THEMA}'`) === '2' && sql(`select klasse_id from thema_info where thema_id = '${THEMA}'`) === String(G1), 'Original unverändert');
    pruef(sql(`select coalesce(eingeloest_klasse_id::text, '') || '|' || coalesce(eingeloest_von, '') from weitergabe where token_hash = '${hash}'`) === `${N}|${C}`, 'Link als eingelöst markiert');
    pruef(sql(`select count(*) from protokoll where zeit > now() - interval '10 minutes' and text like '%übernommen: neue Gruppe #${N} mit 1 kopierten Themen%'`) !== '0', 'Protokoll: übernommen');
    const lern = await text(c, '#lernstoff');
    pruef(lern.includes(TITEL), '„Lernstoff der Gruppe“ zeigt die Kopie');
    pruef((await c.goto(B + '/' + neuId)).status() === 200, 'Kopie lesbar');
    pruef((await l.goto(B + '/' + neuId)).status() === 404, 'lehrerin: Kopie nicht');
    await c.goto(B + `/gruppen/weitergabe/${token}`);
    pruef((await text(c, '[data-test=weitergabe-ungueltig]')).includes('Schon eingelöst') && (await c.locator('[data-test=weitergabe-einloesen]').count()) === 0, 'zweites Mal: „Schon eingelöst“');
    pruef((await c.goto(B + '/gruppen/weitergabe/p93-unbekannter-token-xyz')).status() === 404, 'unbekannter Link → 404');

    console.log('8 Schalter aus: Routen und Knöpfe weg');
    await a.goto(B + `/gruppen/${G1}`);
    await a.click('[data-test=weitergabe-erstellen]');
    await a.waitForSelector('[data-test=weitergabe-link]', { timeout: 15000 });
    const token2 = (await a.inputValue('[data-test=weitergabe-link]')).split('/gruppen/weitergabe/')[1];
    sql(`update "user" set tester = false where username in ('lehrerin', 'schueler.a')`);
    pruef((await l.goto(B + `/gruppen/weitergabe/${token2}`)).status() === 404, 'lehrerin (kein Tester): Weitergabe-Seite 404');
    await a.goto(B + `/gruppen/${G1}`);
    pruef((await a.locator('#teilen-verwalten').count()) === 0, 'schueler.a (kein Tester): kein „Teilen“');
    pruef(sql(`select eingeloest_am is null from weitergabe where von_klasse_id = ${G1} and token_hash = '${crypto.createHash('sha256').update(token2).digest('hex')}'`) === 't', 'zweiter Link nicht eingelöst');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    aufraeumen();
    for (const z of vorher) {
      const [n, t, m] = z.split('|');
      sql(`update "user" set tester = ${t === 'true'}, mind14 = ${m === '' ? 'null' : m === 'true' || m === 't'} where username = '${n}'`);
    }
    if (stufeVorher) sql(`update funktion_schalter set stufe = '${stufeVorher}' where schluessel = 'teilen'`);
    else sql(`insert into funktion_schalter (schluessel, stufe) values ('teilen', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

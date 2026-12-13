// Etappe 15 · Baukasten Einfach/Profi, Plus-Abzeichen, KI-Zähler (Schalter „baukasten_modi“, lib/baukasten-modus.ts,
// lib/plus-funktionen.ts, app/baukasten/[seite]/Einfach.tsx):
// Gruppen-Lernstoff per SQL wie in p97 (p110.schueler hat hochgeladen, Tester, mind. 14); eine eigene Seite der Lehrerin.
// 1 Schüler (Tester) startet in „Einfach“: nur 6 Bausteine, keine Vorlagen/Versionen/Geräte, großer KI-Knopf
//   „Mach daraus eine Lernseite“, Plus-Abzeichen „Plus · gerade gratis“, KI-Zähler „heute noch X von Y“
// 2 Wechsel zu „Profi“: alle Bausteine, Vorlagen; Wahl gespeichert und nach Neuladen noch Profi
// 3 KI-Zähler: Tutor-Frage (Mock-KI) → im Tutor und im Baukasten eins weniger
// 4 Lehrerin (Tester) startet in „Profi“
// 5 Schalter aus: kein Umschalter, kein Abzeichen, kein Zähler – Baukasten und Tutor wie vorher
// Am Ende: Personen, Gruppe, Themen, Seiten, Fragen weg; Lehrerin und Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  // Puck lädt https://cdn.puck.run/editor/inter.css – die CSP blockt das (gewollt), siehe p97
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

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert
const N = 'p110.schueler', SID = 'p110_schueler-id';
const THEMA = 'mathematik/p110-gruppe', THEMA_L = 'mathematik/p110-lehrerin';
const START = [{ id: 'p110-text', typ: 'text', md: 'P110 Inhalt aus dem Upload' }];
const EINFACH = ['bild', 'kasten', 'lernkarten', 'quiz', 'text', 'ueberschrift'];
const HEUTE = `(now() at time zone 'Europe/Vienna')::date`;
const LEHRERIN = sql(`select id from "user" where username = 'lehrerin'`);
const lehrerinAlt = sql(`select tester::text || '|' || coalesce(baukasten_modus, '') from "user" where id = '${LEHRERIN}'`).split('|');
// ohne Zeile: „tester“ wie in den Grunddaten (tests/e2e/basis/daten.sql; die Vorgabe in lib/schalter.ts ist „fertig“)
const stufeAlt = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'baukasten_modi'), 'tester')`);

function aufraeumen() {
  sql(`delete from tutor_frage where user_id = '${SID}';
    delete from tutor_chat where user_id = '${SID}';
    delete from stoff_seite_version where seite_id in (select id from stoff_seite where slug like 'p110-%');
    delete from seitenaufruf where thema_id like '%/p110-%';
    delete from stoff_seite where slug like 'p110-%';
    delete from thema_info where thema_id in ('${THEMA}', '${THEMA_L}');
    delete from stoff_thema where fach = 'mathematik' and slug in ('p110-gruppe', 'p110-lehrerin');
    delete from klasse where name = 'p110-Lerngruppe';
    delete from "user" where username like 'p110.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Stufe des Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) – wie in p97 */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“
  for (const aktion of ['wieder', 'test']) {
    const k = admin.locator(`#schalter-fertig tr[data-schalter="baukasten_modi"] [data-aktion="${aktion}"]`);
    if (!(await k.count())) continue;
    await k.locator('button').first().click();
    await k.locator('button[data-bestaetigen]').click();
    await k.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator('select[name="stufe-baukasten_modi"]');
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator('tr[data-schalter="baukasten_modi"] .meldung.ok').waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator('select[name="stufe-baukasten_modi"]').selectOption(wert);
  await admin.locator('tr[data-schalter="baukasten_modi"] .meldung.ok').waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

/** Baukasten öffnen und warten, bis Puck die Seite zeigt */
async function baukasten(p, id) {
  await p.goto(B + '/baukasten/' + id);
  await p.waitForSelector('.bkx-blatt .bk-seite', { timeout: 60000 });
  await p.waitForTimeout(500);
}
/** sichtbare Bausteine der Palette (data-typ) */
// Puck zeichnet jeden Eintrag zweimal (Hintergrund + ziehbar), darum ohne Doppelte
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))].sort());
const modus = (p) => p.locator('.bkx-voll').getAttribute('data-modus');
const zaehlerIn = async (p, sel) => { const z = p.locator(`${sel} [data-ki-zaehler]`).first(); return (await z.count()) ? Number(await z.getAttribute('data-ki-zaehler')) : null; };

(async () => {
  aufraeumen();
  sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
    select '${SID}', '${N}', '${N}@example.org', true, '${N}', '${N}', 'mitglied', 'P110', 'Schueler', haupt_schule_id, true, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
  sql(`insert into account (id, account_id, provider_id, user_id, password) select 'p110_schueler-acc', '${SID}', 'credential', '${SID}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  sql(`insert into ki_einwilligung (user_id, version) values ('${SID}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p110-Lerngruppe', '2026/27', 'P11T-ESTG', 'gruppe', '${SID}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${SID}', 'gruppen_admin')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p110-gruppe', 'P110 Gruppenstoff', '2026-12-01', '', true, '${SID}'), ('mathematik', 'p110-lehrerin', 'P110 Lehrerin', '2026-12-01', '', false, '${LEHRERIN}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${SID}', ${G}, true), ('${THEMA_L}', '${LEHRERIN}', null, true)`);
  const seite = (thema, slug, von) =>
    sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
      values ('${thema}', '${slug}', 'P110 Seite', '', '', '${JSON.stringify(START)}'::jsonb, true, 10, '${von}', '${von}') returning id`).split('\n')[0];
  const S = seite(THEMA, 'p110-stoff', SID);
  const SL = seite(THEMA_L, 'p110-lehrer', LEHRERIN);
  sql(`update "user" set tester = true, baukasten_modus = null where id = '${LEHRERIN}'`);

  const b = await chromium.launch();
  const seiten = [];
  let admin = null;
  try {
    admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'tester');
    const startphase = sql(`select coalesce((select wert from einstellung where schluessel = 'plaene_startphase'), '{}')`);

    console.log('1 Schüler (Tester) startet in „Einfach“');
    const s = await login(b, N, PW);
    seiten.push(s);
    await baukasten(s, S);
    pruef((await modus(s)) === 'einfach', `Start-Modus Einfach (${await modus(s)})`);
    pruef((await s.locator('.bkx-modus [data-modus="einfach"]').getAttribute('aria-checked')) === 'true', 'Umschalter oben: „Einfach“ gewählt');
    const pe = await palette(s);
    pruef(JSON.stringify(pe) === JSON.stringify(EINFACH), `reduzierte Palette: ${pe.join(', ')}`);
    pruef((await s.getByRole('tab', { name: 'Vorlagen' }).count()) === 0 && (await s.getByRole('button', { name: 'Verlauf' }).count()) === 0 && (await s.locator('.bkx-geraete').count()) === 0, 'keine Vorlagen, Versionen, Geräte-Vorschau');
    pruef((await s.locator('[data-ki-lernseite]').innerText()).includes('Mach daraus eine Lernseite'), 'großer KI-Knopf „Mach daraus eine Lernseite“');
    pruef((await s.locator('[data-ki-seite]').count()) === 1, 'Knopf „Ganze Seite mit KI verbessern“ in der Leiste (Einfach)');
    const marke = s.locator('[data-plus-marke="baukasten_lernseite"]');
    const markeText = (await marke.count()) ? await marke.innerText() : '';
    if (startphase.includes('"an":false')) console.log('  (Startphase im Admin aus – „gerade gratis“ übersprungen)');
    else pruef(/Plus · gerade gratis/.test(markeText), `Plus-Abzeichen: ${markeText.split('\n')[0]}`);
    const x = await zaehlerIn(s, '.bkx-einfach-ki');
    const zt = x === null ? '' : await s.locator('.bkx-einfach-ki [data-ki-zaehler]').innerText();
    pruef(x !== null && x > 0 && /^heute noch \d+ von \d+$/.test(zt.trim()), `KI-Zähler im Baukasten: „${zt}“`);

    console.log('2 Wechsel zu „Profi“, Wahl gemerkt');
    await s.locator('.bkx-modus [data-modus="profi"]').click();
    await warte(async () => (await modus(s)) === 'profi', 5000);
    const pp = await palette(s);
    pruef((await modus(s)) === 'profi' && pp.length > EINFACH.length && pp.includes('spalten2'), `Profi: alle Bausteine (${pp.length})`);
    pruef((await s.getByRole('tab', { name: 'Vorlagen' }).count()) === 1 && (await s.getByRole('button', { name: 'Verlauf' }).count()) === 1, 'Profi: Vorlagen und Versionen');
    pruef(await warte(async () => sql(`select baukasten_modus from "user" where id = '${SID}'`) === 'profi', 10000), 'Wahl gespeichert (user.baukasten_modus = profi)');
    await baukasten(s, S);
    pruef((await modus(s)) === 'profi', 'nach Neuladen noch Profi');

    console.log('3 KI-Zähler sinkt nach einer Tutor-Frage (Mock-KI)');
    await s.goto(B + '/tutor');
    await s.locator('.tutor-fuss').first().waitFor({ timeout: 15000 });
    const t0 = await zaehlerIn(s, '.tutor-fuss');
    const tt = t0 === null ? '' : await s.locator('.tutor-fuss [data-ki-zaehler]').innerText();
    pruef(t0 === x && /heute noch \d+ von \d+ Fragen/.test(tt), `Tutor: „${tt}“ (Baukasten ${x})`);
    await s.locator('.tutor-eingabe textarea').fill('P110 Was ist eine Ableitung?');
    await s.locator('.tutor-eingabe button[type=submit]').click();
    pruef(await warte(async () => (await zaehlerIn(s, '.tutor-fuss')) === t0 - 1, 30000), `Tutor: nach der Frage ${await zaehlerIn(s, '.tutor-fuss')} (vorher ${t0})`);
    await s.waitForTimeout(1500);
    pruef(sql(`select count(*) from tutor_frage where user_id = '${SID}' and tag = ${HEUTE}`) === '1', 'eine Frage gebucht');
    await baukasten(s, S);
    await s.locator('.bkx-modus [data-modus="einfach"]').click();
    await s.locator('.bkx-einfach-ki').waitFor({ timeout: 5000 });
    pruef((await zaehlerIn(s, '.bkx-einfach-ki')) === x - 1, `Baukasten: jetzt ${await zaehlerIn(s, '.bkx-einfach-ki')} (vorher ${x})`);

    console.log('4 Lehrerin startet in „Profi“');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    await baukasten(l, SL);
    pruef((await modus(l)) === 'profi', `Lehrerin: Start-Modus Profi (${await modus(l)})`);
    pruef((await l.getByRole('tab', { name: 'Vorlagen' }).count()) === 1 && (await palette(l)).length > EINFACH.length, 'Lehrerin: volle Palette und Vorlagen');
    pruef((await l.locator('[data-ki-zaehler]').count()) === 0, 'Lehrerin: kein Zähler im Baukasten (Seitenbau läuft übers Monatsbudget)');

    console.log('5 Schalter aus: wie vorher');
    await stufe(admin, 'aus');
    await baukasten(s, S);
    pruef((await s.locator('.bkx-voll').getAttribute('data-modus')) === null && (await s.locator('.bkx-modus').count()) === 0, 'kein Umschalter (trotz gemerktem „Einfach“)');
    pruef((await s.getByRole('tab', { name: 'Vorlagen' }).count()) === 1 && (await palette(s)).length > EINFACH.length, 'volle Palette wie bisher');
    pruef((await s.locator('[data-plus-marke], [data-ki-zaehler], [data-ki-lernseite]').count()) === 0, 'kein Plus-Abzeichen, kein Zähler, kein Lernseiten-Knopf');
    await s.goto(B + '/tutor');
    await s.locator('.tutor-fuss').first().waitFor({ timeout: 15000 });
    const ta = await s.locator('.tutor-fuss').first().innerText();
    pruef((await s.locator('.tutor-fuss [data-ki-zaehler]').count()) === 0 && /Noch \d+ von \d+ Fragen heute/.test(ta), `Tutor wie bisher: „${ta.split('\n')[0]}“`);

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    try { if (admin) await stufe(admin, stufeAlt); } catch (e) { console.log('  Schalter nicht zurückgesetzt:', e.message); }
    await b.close();
    sql(`update "user" set tester = ${lehrerinAlt[0] === 'true'}, baukasten_modus = ${lehrerinAlt[1] ? `'${lehrerinAlt[1]}'` : 'null'} where id = '${LEHRERIN}'`);
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

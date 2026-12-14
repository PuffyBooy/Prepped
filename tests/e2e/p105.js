// Etappe 10 · Lernseiten-Ansichten (Schalter „lernseiten_ansichten“, components/ansichten/LernAnsichten.tsx, lib/ansichten.ts,
// lib/fach-typ.ts, app/[fach]/[thema]/[bereich]): Gruppen-Lernstoff per SQL (Fach mathematik), zwei eigene Personen:
//   p105.t (Tester), p105.n (kein Tester)
// 1 Tester, Seite ohne Jahreszahlen: Umschalter Spickzettel/Kapitel/Zeitstrahl, Zeitstrahl ausgegraut; Start = Spickzettel
//   (Fach-Typ mathe_naturwiss), Kärtchen mit Merkkasten, Übungen darunter, Prep-Liste mit 2 Abschnitten, ruhige Farbregel
// 2 Kapitel wählen → Inhaltsverzeichnis, gespeichert (seiten_ansicht), nach dem Neuladen wieder Kapitel
// 3 Seite mit Jahreszahlen und KI-Vorschlag „zeitstrahl“: startet als Zeitstrahl, drei Ereignisse mit Datum
// 4 Admin: Fach-Typ im Fach ändern → Akzent/Typ auf der Lernseite (data-fach-typ); danach wieder automatisch
// 5 Ohne Schalter (p105.n): alte Ansicht, kein Umschalter
// Am Ende: Personen, Gruppe, Thema, Seiten (und damit die gemerkten Ansichten) weg, Fach-Typ wie vorher.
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
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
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

const K = 'lernseiten_ansichten';
const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = [['p105.t', true], ['p105.n', false]];
const THEMA = 'mathematik/p105-gruppe';
const OHNE = `/${THEMA}/p105-ohne`;
const JAHRE = `/${THEMA}/p105-jahre`;
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const FACH_TYP_VORHER = sql(`select coalesce((select typ from fach_typ where slug = 'mathematik'), '')`);

// Seite ohne Jahreszahlen: zwei Abschnitte, Merkkasten, Liste, Quiz
const BL_OHNE = [
  { id: 'p105-u1', typ: 'ueberschrift', text: 'Begriffe' },
  { id: 'p105-t1', typ: 'text', md: 'P105 erster Satz über Terme. Der zweite Satz erklärt **Variablen**.' },
  { id: 'p105-k1', typ: 'kasten', art: 'merke', titel: '', md: 'P105 Merksatz' },
  { id: 'p105-u2', typ: 'ueberschrift', text: 'Regeln' },
  { id: 'p105-t2', typ: 'text', md: '- Punkt A\n- Punkt B' },
  { id: 'p105-q1', typ: 'quiz', titel: 'P105 Quiz', fragen: [{ frage: 'Wie viel ist 1+1?', antworten: ['2', '3'], richtig: 0, erklaerung: '' }] },
];
// Seite mit Jahreszahlen in den Überschriften
const BL_JAHRE = [
  { id: 'p105-v', typ: 'text', md: 'P105 Ursachen: Nationalismus und Bündnisse.' },
  { id: 'p105-j1', typ: 'ueberschrift', text: '1914: Attentat von Sarajevo' },
  { id: 'p105-j1t', typ: 'text', md: 'Der Thronfolger wird erschossen.' },
  { id: 'p105-j2', typ: 'ueberschrift', text: '1917: Kriegseintritt der USA' },
  { id: 'p105-j2t', typ: 'text', md: 'Die USA treten in den Krieg ein.' },
  { id: 'p105-j3', typ: 'ueberschrift', text: '1918: Kriegsende' },
  { id: 'p105-j3t', typ: 'text', md: 'Waffenstillstand im November.' },
];

function aufraeumen() {
  sql(`delete from seitenaufruf where thema_id like '%/p105-%';
    delete from stoff_seite where slug like 'p105-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p105-gruppe';
    delete from klasse where name = 'p105-Lerngruppe';
    delete from "user" where username like 'p105.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Stufe des Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert) {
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

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P105', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const T = uid('p105.t'), N = uid('p105.n');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p105-Lerngruppe', '2026/27', 'P105-ANSI', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${N}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p105-gruppe', 'P105 Gruppenstoff', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, true)`);
  const seite = (slug, titel, bloecke, vorschlag) =>
    sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von, ansicht_vorschlag)
      values ('${THEMA}', '${slug}', '${titel}', '', '', '${JSON.stringify(bloecke).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}', ${vorschlag ? `'${vorschlag}'` : 'null'}) returning id`).split('\n')[0];
  const S1 = seite('p105-ohne', 'P105 Ohne Jahre', BL_OHNE, null);
  seite('p105-jahre', 'P105 Mit Jahren', BL_JAHRE, 'zeitstrahl');
  sql(`delete from fach_typ where slug = 'mathematik'`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'tester');

    console.log('1 Tester, Seite ohne Jahreszahlen: Umschalter, Zeitstrahl ausgegraut, Start Spickzettel');
    const t = await login(b, 'p105.t', PW);
    seiten.push(t);
    await t.goto(B + OHNE);
    await t.waitForSelector('.ansicht-umschalter', { timeout: 15000 });
    const knopf = (p, a) => p.locator(`.ansicht-umschalter button[data-ansicht="${a}"]`);
    const namen = await t.locator('.ansicht-umschalter button').allInnerTexts();
    pruef(namen.map((x) => x.trim()).join(',') === 'Spickzettel,Kapitel,Zeitstrahl', 'Umschalter zeigt Spickzettel, Kapitel, Zeitstrahl: ' + namen.join(','));
    pruef(await knopf(t, 'zeitstrahl').isDisabled(), 'Zeitstrahl ausgegraut (keine Jahreszahlen)');
    pruef(!(await knopf(t, 'spickzettel').isDisabled()) && !(await knopf(t, 'kapitel').isDisabled()), 'Spickzettel und Kapitel wählbar');
    pruef((await t.locator('.ansichten').getAttribute('data-ansicht')) === 'spickzettel', 'Start: Spickzettel (Fach-Typ Mathe & Naturwissenschaften)');
    pruef((await t.locator('main').getAttribute('data-fach-typ')) === 'mathe_naturwiss', 'Fach-Typ aus dem Namen: mathe_naturwiss');
    pruef((await t.locator('main.ansicht-ruhig').count()) === 1, 'ruhige Farbregel (main.ansicht-ruhig)');
    pruef((await t.locator('.spick-karte').count()) === 2, 'zwei Kärtchen (ein Abschnitt je Kärtchen)');
    pruef((await t.locator('.spick-karte .bk-merke').innerText()).includes('P105 Merksatz'), 'Merkkasten im Kärtchen');
    pruef((await t.locator('.spick-karte .spick-punkte li').count()) >= 4, 'Text als Stichpunkte (2 Sätze + 2 Listenpunkte)');
    pruef((await t.locator('.ansicht-ueben').innerText()).includes('P105 Quiz'), 'Quiz unter „Üben & Material“');
    pruef(await warte(async () => (await t.locator('.seiten-prep li').count()) === 2, 5000), 'Prep-Liste mit 2 Abschnitten');

    console.log('2 Kapitel wählen, nach dem Neuladen gemerkt');
    await knopf(t, 'kapitel').click();
    pruef((await t.locator('.ansichten').getAttribute('data-ansicht')) === 'kapitel', 'Ansicht Kapitel');
    pruef((await t.locator('.kapitel-inhalt a').count()) === 2, 'Inhaltsverzeichnis mit 2 Kapiteln');
    pruef((await t.locator('.ansichten .bk-seite').first().innerText()).includes('P105 Quiz'), 'Kapitel zeigt alles im Lesefluss');
    pruef(await warte(async () => sql(`select ansicht from seiten_ansicht where user_id = '${T}' and seite_id = ${S1}`) === 'kapitel'), 'Wahl gespeichert (seiten_ansicht)');
    await t.reload();
    await t.waitForSelector('.ansicht-umschalter', { timeout: 15000 });
    pruef((await t.locator('.ansichten').getAttribute('data-ansicht')) === 'kapitel', 'nach dem Neuladen: Kapitel');
    pruef((await knopf(t, 'kapitel').getAttribute('aria-pressed')) === 'true', 'Knopf „Kapitel“ gedrückt');
    pruef(await warte(async () => (await t.locator('.seiten-prep li').count()) === 2, 5000), 'Prep-Liste auch in Kapitel mit 2 Abschnitten');

    console.log('3 Seite mit Jahreszahlen: Start Zeitstrahl (KI-Vorschlag)');
    await t.goto(B + JAHRE);
    await t.waitForSelector('.ansicht-umschalter', { timeout: 15000 });
    pruef(!(await knopf(t, 'zeitstrahl').isDisabled()), 'Zeitstrahl wählbar');
    pruef((await t.locator('.ansichten').getAttribute('data-ansicht')) === 'zeitstrahl', 'Start: Zeitstrahl');
    const daten = await t.locator('.zs-ereignis .zs-datum').allInnerTexts();
    pruef(daten.join(',') === '1914,1917,1918', 'drei Ereignisse mit Datum: ' + daten.join(','));
    pruef((await t.locator('.zs-ereignis h3').first().innerText()).trim() === 'Attentat von Sarajevo', 'Titel ohne Jahreszahl');
    pruef((await t.locator('.zs-rahmen').first().innerText()).includes('P105 Ursachen'), 'Text vor dem ersten Datum oben im Rahmen');

    console.log('4 Admin ändert den Fach-Typ');
    await admin.goto(B + '/admin/faecher/mathematik');
    await admin.locator('select[name="fach-typ"]').selectOption('sprache');
    await admin.locator('.fach-typ-wahl .meldung.ok').waitFor({ timeout: 10000 });
    pruef(sql(`select typ from fach_typ where slug = 'mathematik'`) === 'sprache', 'fach_typ gespeichert');
    await t.goto(B + OHNE);
    await t.waitForSelector('.ansicht-umschalter', { timeout: 15000 });
    pruef((await t.locator('main').getAttribute('data-fach-typ')) === 'sprache', 'Lernseite: Fach-Typ sprache');
    await admin.goto(B + '/admin/faecher/mathematik');
    await admin.locator('select[name="fach-typ"]').selectOption('');
    await admin.locator('.fach-typ-wahl .meldung.ok').waitFor({ timeout: 10000 });
    pruef(sql(`select count(*) from fach_typ where slug = 'mathematik'`) === '0', '„Automatisch“ löscht die Einstellung');

    console.log('5 Ohne Schalter: alte Ansicht');
    const n = await login(b, 'p105.n', PW);
    seiten.push(n);
    await n.goto(B + OHNE);
    await n.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await n.locator('main').innerText()).includes('P105 erster Satz'), 'p105.n sieht die Lernseite');
    pruef((await n.locator('.ansicht-umschalter').count()) === 0, 'kein Umschalter');
    pruef((await n.locator('main.ansicht-ruhig').count()) === 0 && (await n.locator('.spick-karte').count()) === 0, 'alte Darstellung (keine ruhige Farbregel, kein Spickzettel)');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
    if (FACH_TYP_VORHER) sql(`insert into fach_typ (slug, typ) values ('mathematik', '${FACH_TYP_VORHER}') on conflict (slug) do update set typ = excluded.typ`);
    else sql(`delete from fach_typ where slug = 'mathematik'`);
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

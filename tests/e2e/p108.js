// Etappe 13 · Fach-Bausteine (Schalter „faecher_bausteine“, components/bloecke/FaecherBausteine.tsx, lib/bloecke.ts):
// Gruppen-Lernstoff per SQL (Fach biologie, Typ Text & Gesellschaft) mit allen acht neuen Bausteinen, zwei eigene Personen:
//   p108.t (Tester), p108.n (kein Tester)
// 1 Ursache → Folge: Glied aufklappen (aria-expanded, Erklärung), „Alle aufklappen“; Personen-Karte, Pro/Contra
// 2 Zeitstrahl-Quiz: gemischt prüfen → falsch; Nochmal, mit Knöpfen und Alt+Pfeiltaste sortieren → „Alles richtig!“ mit Daten
// 3 Begriffe-Memo: falsches Paar → „Passt nicht“, dann alle Paare → „Alle 3 Paare gefunden“
// 4 Quellen-Arbeit: Musterantwort aufdecken und wieder zudecken
// 5 Beschriftung: Schema (SVG) mit 3 Nummern; eine falsch → „2 von 3 richtig“ mit Lösung; Nochmal, alle richtig
// 6 Ablauf/Kreislauf: nächster Schritt, alle aufdecken (Knoten im Kreis markiert)
// 7 Ohne Schalter (p108.n): alle acht Bausteine als Text (.fb-ersatz), keine Übung, kein Fehler
// Am Ende: Personen, Gruppe, Thema, Seite weg.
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

const K = 'faecher_bausteine';
const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = [['p108.t', true], ['p108.n', false]];
const THEMA = 'biologie/p108-gruppe';
const SEITE = `/${THEMA}/p108-bausteine`;
const uid = (n) => sql(`select id from "user" where username = '${n}'`);

// richtige Reihenfolge des Zeitstrahl-Quiz
const EREIGNISSE = [
  { datum: '28.6.1914', text: 'P108 Attentat von Sarajevo' },
  { datum: '1917', text: 'P108 Kriegseintritt der USA' },
  { datum: '11.11.1918', text: 'P108 Waffenstillstand' },
  { datum: '1919', text: 'P108 Vertrag von Saint-Germain' },
];
const MEMO = [
  { begriff: 'P108 Mitose', erklaerung: 'Teilung des Zellkerns' },
  { begriff: 'P108 Osmose', erklaerung: 'Wasser wandert durch eine Membran' },
  { begriff: 'P108 Enzym', erklaerung: 'Eiweiß, das Reaktionen beschleunigt' },
];
const TEILE = [
  { begriff: 'Zellwand', hinweis: 'P108 ganz außen, fest' },
  { begriff: 'Zellmembran', hinweis: 'P108 dünne Haut darunter' },
  { begriff: 'Zellkern', hinweis: 'P108 innen, Steuerzentrale' },
];
const BLOECKE = [
  { id: 'p108-u1', typ: 'ueberschrift', text: 'P108 Bausteine' },
  { id: 'p108-t1', typ: 'text', md: 'P108 Einleitung.' },
  { id: 'p108-ke', typ: 'kette', titel: 'P108 Wie kam es zum Krieg?', glieder: [
    { art: 'ursache', titel: 'P108 Bündnisse', erklaerung: 'P108 Erklärung Bündnisse: Zwei Lager stehen sich gegenüber.' },
    { art: 'ausloeser', titel: 'P108 Attentat', erklaerung: 'P108 Erklärung Attentat' },
    { art: 'folge', titel: 'P108 Kriegserklärung', erklaerung: '' },
  ] },
  { id: 'p108-pe', typ: 'person', name: 'P108 Joseph II.', zeit: '1741–1790', rolle: 'Kaiser', bekannt: 'P108 Toleranzpatent', fakten: ['P108 Leibeigenschaft aufgehoben'], zitat: 'Alles für das Volk, nichts durch das Volk', zitatQuelle: 'zugeschrieben', achtung: 'P108 nicht mit Maria Theresia verwechseln' },
  { id: 'p108-ve', typ: 'vergleich', titel: 'P108 Pro und Contra', spalten: [{ titel: 'Pro', punkte: ['P108 schnell'] }, { titel: 'Contra', punkte: ['P108 teuer'] }], fazit: 'P108 Fazit' },
  { id: 'p108-zq', typ: 'zeitquiz', titel: 'P108 Zeitstrahl-Quiz', ereignisse: EREIGNISSE },
  { id: 'p108-me', typ: 'memo', titel: 'P108 Memo', paare: MEMO },
  { id: 'p108-qu', typ: 'quelle', titel: 'P108 Quelle', text: 'P108 Es war Mein sehnlichster Wunsch …', herkunft: 'P108 Franz Joseph, 28.7.1914', fragen: [{ frage: 'P108 Nenne den Verfasser.', muster: 'P108 Musterantwort Franz Joseph' }] },
  { id: 'p108-be', typ: 'beschriftung', titel: 'P108 Pflanzenzelle', form: 'schichten', mitte: 'Zelle', teile: TEILE },
  { id: 'p108-kr', typ: 'kreislauf', titel: 'P108 Wasserkreislauf', kreis: true, schritte: [
    { titel: 'P108 Verdunsten', text: 'P108 Sonne erwärmt Wasser.' },
    { titel: 'P108 Kondensieren', text: '' },
    { titel: 'P108 Niederschlag', text: '' },
  ] },
];

function aufraeumen() {
  sql(`delete from seitenaufruf where thema_id like '%/p108-%';
    delete from seiten_ansicht where seite_id in (select id from stoff_seite where slug like 'p108-%');
    delete from stoff_seite where slug like 'p108-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'biologie' and slug = 'p108-gruppe';
    delete from klasse where name = 'p108-Lerngruppe';
    delete from "user" where username like 'p108.%';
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

/** Texte der Zeitstrahl-Einträge in der aktuellen Reihenfolge */
const zeitTexte = async (p) => (await p.locator('.fb-zeitquiz .fb-zeit-ereignis .fb-zeit-text').allInnerTexts()).map((x) => x.trim());

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P108', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const T = uid('p108.t'), N = uid('p108.n');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p108-Lerngruppe', '2026/27', 'P108-FACH', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${N}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('biologie', 'p108-gruppe', 'P108 Gruppenstoff', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, true)`);
  sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${THEMA}', 'p108-bausteine', 'P108 Fach-Bausteine', '', '', '${JSON.stringify(BLOECKE).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'tester');

    console.log('1 Ursache → Folge aufklappen, Personen-Karte, Pro/Contra');
    const t = await login(b, 'p108.t', PW);
    seiten.push(t);
    await t.goto(B + SEITE);
    await t.waitForSelector('.fb-kette', { timeout: 15000 });
    pruef((await t.locator('.fb-ersatz').count()) === 0, 'Tester: keine Text-Ersatzdarstellung');
    const glied = t.locator('.fb-kette .fb-glied-knopf').first();
    pruef((await glied.getAttribute('aria-expanded')) === 'false', 'Glied zu (aria-expanded=false)');
    pruef((await t.locator('.fb-glied-erklaerung').count()) === 0, 'keine Erklärung sichtbar');
    await glied.click();
    pruef((await glied.getAttribute('aria-expanded')) === 'true', 'Glied aufgeklappt (aria-expanded=true)');
    pruef((await t.locator('.fb-glied-erklaerung').first().innerText()).includes('P108 Erklärung Bündnisse'), 'Erklärung sichtbar');
    pruef((await t.locator('.fb-kette .fb-art').allInnerTexts()).map((x) => x.trim().toLowerCase()).join(',') === 'ursache,auslöser,folge', 'Arten: Ursache, Auslöser, Folge');
    pruef((await t.locator('.fb-kette .fb-glied-fest').innerText()).includes('P108 Kriegserklärung'), 'Glied ohne Erklärung ohne Knopf');
    await t.locator('.fb-kette .fb-kopf button').click();
    pruef((await t.locator('.fb-glied-erklaerung').count()) === 2, '„Alle aufklappen“ zeigt beide Erklärungen');
    const person = await t.locator('.fb-person').innerText();
    pruef(person.includes('P108 Joseph II.') && person.includes('1741–1790') && person.includes('P108 Toleranzpatent') && person.includes('Alles für das Volk'), 'Personen-Karte: Name, Zeit, bekannt für, Zitat');
    pruef((await t.locator('.fb-vergleich .fb-spalte').count()) === 2, 'Pro/Contra: zwei Spalten');

    console.log('2 Zeitstrahl-Quiz sortieren');
    const zq = t.locator('.fb-zeitquiz');
    const start = await zeitTexte(t);
    pruef(start.length === 4 && start.join('|') !== EREIGNISSE.map((e) => e.text).join('|'), 'gemischt angezeigt (nicht schon richtig)');
    pruef((await zq.locator('.fb-zeit-datum').count()) === 0, 'Daten vor dem Prüfen versteckt');
    await zq.getByRole('button', { name: 'Prüfen' }).click();
    pruef(!(await zq.locator('.fb-ergebnis').innerText()).includes('Alles richtig') && (await zq.locator('.fb-zeit-ereignis.falsch').count()) > 0, 'gemischt geprüft: falsch markiert');
    await zq.getByRole('button', { name: 'Nochmal' }).click();
    let tastatur = false;
    for (let ziel = 0; ziel < EREIGNISSE.length; ziel++) {
      for (let runde = 0; runde < 6; runde++) {
        const jetzt = (await zeitTexte(t)).indexOf(EREIGNISSE[ziel].text);
        if (jetzt <= ziel) break;
        const zeile = zq.locator('.fb-zeit-ereignis').nth(jetzt);
        if (!tastatur) {
          // einmal mit der Tastatur: Alt+↑ auf dem fokussierten Eintrag
          await zeile.focus();
          await t.keyboard.press('Alt+ArrowUp');
          tastatur = true;
          const fokus = await t.evaluate(() => document.activeElement?.textContent || '');
          pruef(fokus.includes(EREIGNISSE[ziel].text), 'Alt+↑ verschiebt, Fokus bleibt auf dem Eintrag');
        } else await zeile.locator('button[data-richtung="hoch"]').click();
      }
    }
    pruef((await zeitTexte(t)).join('|') === EREIGNISSE.map((e) => e.text).join('|'), 'sortiert: ' + (await zeitTexte(t)).join(' / '));
    pruef(tastatur, 'mindestens einmal mit der Tastatur verschoben');
    await zq.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await zq.locator('.fb-ergebnis').innerText()).includes('Alles richtig'), '„Alles richtig!“');
    pruef((await zq.locator('.fb-zeit-ereignis.richtig').count()) === 4, 'alle vier grün');
    pruef((await zq.locator('.fb-zeit-datum').allInnerTexts()).join(',') === EREIGNISSE.map((e) => e.datum).join(','), 'nach dem Prüfen mit Datum');

    console.log('3 Begriffe-Memo');
    const memo = t.locator('.fb-memo');
    const karte = (art, text) => memo.locator(`.fb-memo-karte[data-art="${art}"]`).filter({ hasText: text });
    pruef((await memo.locator('.fb-memo-karte').count()) === 6, 'sechs Kärtchen');
    await karte('begriff', MEMO[0].begriff).click();
    pruef((await karte('begriff', MEMO[0].begriff).getAttribute('aria-pressed')) === 'true', 'Begriff gewählt (aria-pressed)');
    await karte('erklaerung', MEMO[1].erklaerung).click();
    pruef((await memo.locator('.fb-memo-karte.falsch').count()) === 2, 'falsches Paar markiert');
    pruef((await memo.locator('.fb-memo-meldung').innerText()).includes('Passt nicht'), 'Meldung „Passt nicht“');
    for (const p of MEMO) {
      await karte('erklaerung', p.erklaerung).click();
      await karte('begriff', p.begriff).click();
    }
    pruef((await memo.locator('.fb-memo-karte.gefunden').count()) === 6, 'alle Paare gefunden (grün)');
    const memoErg = await memo.locator('.fb-ergebnis').innerText();
    pruef(memoErg.includes('Alle 3 Paare gefunden') && memoErg.includes('1 Fehlversuch'), 'Ergebnis: ' + memoErg);

    console.log('4 Quellen-Arbeit');
    const quelle = t.locator('.fb-quelle');
    pruef((await quelle.locator('blockquote').innerText()).includes('sehnlichster Wunsch') && (await quelle.locator('figcaption').innerText()).includes('Franz Joseph'), 'Quellentext mit Herkunft');
    await quelle.locator('textarea').fill('Kaiser Franz Joseph');
    const auf = quelle.locator('.fb-aufdecken');
    pruef((await quelle.locator('.fb-muster').count()) === 0, 'Musterantwort verdeckt');
    await auf.click();
    pruef((await auf.getAttribute('aria-expanded')) === 'true' && (await quelle.locator('.fb-muster').innerText()).includes('P108 Musterantwort Franz Joseph'), 'Musterantwort aufgedeckt');
    await auf.click();
    pruef((await quelle.locator('.fb-muster').count()) === 0, 'wieder zugedeckt');

    console.log('5 Beschriftung prüfen');
    const be = t.locator('.fb-beschriftung');
    pruef((await be.locator('svg.fb-schema .fb-marke').count()) === 3, 'Schema (SVG) mit 3 Nummern');
    pruef((await be.locator('svg.fb-schema').getAttribute('aria-label') || '').includes('3 nummerierten Stellen'), 'Schema mit Beschreibung für Screenreader');
    const wahl = (i) => be.locator(`select[aria-label="Begriff für Nummer ${i + 1}"]`);
    await wahl(0).selectOption(TEILE[1].begriff);
    await wahl(1).selectOption(TEILE[1].begriff);
    await wahl(2).selectOption(TEILE[2].begriff);
    await be.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await be.locator('.fb-ergebnis').innerText()).includes('2 von 3 richtig'), '„2 von 3 richtig“');
    pruef((await be.locator('.fb-schema-liste li.falsch').count()) === 1 && (await be.locator('.fb-schema-liste li.falsch').innerText()).includes('richtig: Zellwand'), 'falsche Zeile mit Lösung');
    pruef((await be.locator('.fb-marke.falsch').count()) === 1, 'Nummer im Schema rot');
    await be.getByRole('button', { name: 'Nochmal' }).click();
    for (let i = 0; i < 3; i++) await wahl(i).selectOption(TEILE[i].begriff);
    await be.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await be.locator('.fb-ergebnis').innerText()).includes('Alles richtig'), 'alle richtig → „Alles richtig!“');

    console.log('6 Ablauf/Kreislauf');
    const kr = t.locator('.fb-kreislauf');
    pruef((await kr.locator('svg.fb-kreis .fb-knoten').count()) === 3, 'Kreis mit 3 Knoten');
    pruef(!(await kr.locator('.fb-ablauf').innerText()).includes('P108 Verdunsten'), 'Schritte verdeckt');
    await kr.getByRole('button', { name: 'Nächster Schritt' }).click();
    pruef((await kr.locator('.fb-ablauf li.offen').innerText()).includes('P108 Sonne erwärmt Wasser'), 'erster Schritt aufgedeckt mit Erklärung');
    await kr.getByRole('button', { name: 'Alle aufdecken' }).click();
    pruef((await kr.locator('.fb-ablauf li.offen').count()) === 3 && (await kr.locator('.fb-knoten.offen').count()) === 3, 'alle aufgedeckt, Knoten markiert');

    console.log('7 Ohne Schalter: Text statt Übung');
    const n = await login(b, 'p108.n', PW);
    seiten.push(n);
    await n.goto(B + SEITE);
    await n.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await n.locator('.fb-ersatz').count()) === 8, 'acht Bausteine als Text: ' + (await n.locator('.fb-ersatz').count()));
    pruef((await n.locator('.fb-kette, .fb-zeitquiz, .fb-memo, .fb-beschriftung').count()) === 0, 'keine Übungen');
    const text = await n.locator('main').innerText();
    pruef(text.includes('P108 Bündnisse') && text.includes('P108 Joseph II.') && text.includes('Zellwand') && text.includes('P108 Verdunsten'), 'Inhalt als Text lesbar');
    pruef(text.includes('P108 Einleitung.'), 'restliche Seite normal');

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

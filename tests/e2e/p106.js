// Etappe 11 · Sprachen: Vokabeln & Verben (Schalter „sprachen_trainer“, app/sprachen/[fach]/[thema], components/sprachen/,
// lib/sprachen.ts, lib/sprachen-speicher.ts). Gruppen-Lernstoff per SQL im Fach „p106-spanisch“ (Fach-Typ sprache aus dem
// Namen), zwei eigene Personen: p106.t (Tester), p106.n (kein Tester)
// 1 Einstieg: Themen-Seite mit Bereich „Vokabeln & Verben“, Lernseite mit Link in „Gleich üben“
// 2 Liste anlegen durch Einfügen („wort – übersetzung“ pro Zeile), gespeichert mit 3 Vokabeln
// 3 Abfrage Deutsch → Spanisch: richtig (Leitner-Fach 1 → 2), Akzent fehlt (fast richtig mit Hinweis, Fach bleibt),
//   falsch (→ Fehlerheft, kommt am Ende der Runde nochmal), Sonderzeichen-Leiste
// 4 Neu laden: Lernstand gemerkt (Fächer in der Übersicht, nichts mehr fällig in dieser Richtung)
// 5 Konjugation: KI (Mock) erzeugt „tener“, gespeichert; nach dem Neuladen ausfüllen und Feld für Feld prüfen (Regel bei Fehlern)
// 6 Ohne Schalter (p106.n): kein Einstieg auf Thema und Lernseite, /sprachen/… abgeschaltet
// Am Ende: Personen, Gruppe, Thema, Seite, Listen, Verben, Fehlerheft weg.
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

const K = 'sprachen_trainer';
const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = [['p106.t', true], ['p106.n', false]];
const FACH = 'p106-spanisch';
const THEMA = `${FACH}/p106-schule`;
const THEMENSEITE = `/${THEMA}`;
const LERNSEITE = `/${THEMA}/p106-stoff`;
const TRAINER = `/sprachen/${THEMA}`;
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const BL = [
  { id: 'p106-u1', typ: 'ueberschrift', text: 'En el colegio' },
  { id: 'p106-t1', typ: 'text', md: 'P106 Mi mochila es pesada. En la mochila hay un lápiz y un cuaderno.' },
];

function aufraeumen() {
  sql(`delete from fehlerheft where user_id in (select id from "user" where username like 'p106.%');
    delete from vokabel_liste where thema_id = '${THEMA}';
    delete from verb_tabelle where thema_id = '${THEMA}';
    delete from seitenaufruf where thema_id like '${THEMA}/%';
    delete from stoff_seite where thema_id = '${THEMA}';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = '${FACH}';
    delete from fach_info where slug = '${FACH}';
    delete from fach_typ where slug = '${FACH}';
    delete from klasse where name = 'p106-Lerngruppe';
    delete from "user" where username like 'p106.%';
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

/** Antwort tippen, prüfen, auf das Ergebnis warten */
async function antworten(p, text) {
  await p.locator('.sp-eingabe').fill(text);
  await p.locator('.sp-abfrage button[type=submit]').click();
  await p.locator('.sp-ergebnis').waitFor({ timeout: 10000 });
  return { urteil: (await p.locator('.sp-ergebnis').getAttribute('class')).replace('sp-ergebnis', '').trim(), text: await p.locator('.sp-ergebnis').innerText() };
}
async function weiter(p) {
  await p.locator('.sp-abfrage button[type=submit]').click();
  await p.waitForFunction(() => !document.querySelector('.sp-ergebnis'), null, { timeout: 5000 });
}
const frage = (p) => p.locator('.sp-frage').innerText();

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P106', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const T = uid('p106.t'), N = uid('p106.n');
  // KI-Konjugation: Schüler:innen brauchen die KI-Einwilligung (lib/einwilligung.ts)
  sql(`insert into ki_einwilligung (user_id, version) values ('${T}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p106-Lerngruppe', '2026/27', 'P106-SPRA', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${N}', 'schueler')`);
  sql(`insert into fach_info (slug, name) values ('${FACH}', 'P106 Spanisch')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('${FACH}', 'p106-schule', 'P106 En el colegio', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, true)`);
  sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${THEMA}', 'p106-stoff', 'P106 Stoff', '', '', '${JSON.stringify(BL).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'tester');

    console.log('1 Einstieg auf Themen-Seite und Lernseite');
    const t = await login(b, 'p106.t', PW);
    seiten.push(t);
    await t.goto(B + LERNSEITE);
    await t.waitForSelector('.bk-seite, .ansichten', { timeout: 15000 });
    pruef((await t.locator('.sp-einstieg-link').count()) === 1, 'Lernseite: „Vokabeln & Verben“ in „Gleich üben“');
    await t.goto(B + THEMENSEITE);
    await t.waitForSelector('.sp-einstieg', { timeout: 15000 });
    pruef((await t.locator('.sp-einstieg h2').innerText()).includes('Vokabeln & Verben'), 'Themen-Seite: Bereich „Vokabeln & Verben“');
    await t.locator('[data-sprachen-einstieg]').click();
    await t.waitForURL((u) => u.pathname === TRAINER, { timeout: 15000 });
    await t.waitForSelector('.sp-uebersicht', { timeout: 15000 });
    pruef((await t.locator('main').getAttribute('data-fach-typ')) === 'sprache' && (await t.locator('main.ansicht-ruhig').count()) === 1, 'eigene Seite pro Thema, ruhige Farbregel (Fach-Typ sprache)');

    console.log('2 Liste anlegen durch Einfügen');
    await t.getByRole('button', { name: 'Neue Vokabelliste' }).click();
    await t.locator('#sp-titel').fill('P106 Schule');
    await t.locator('#sp-text').fill('la mochila – die Schultasche\nel lápiz – der Bleistift\nhablar – sprechen / reden\nohne Trenner');
    pruef((await t.locator('.sp-formular .hilfe').innerText()).includes('Erkannt: 3 Vokabeln, 1 Zeilen ohne Trenner'), 'Vorschau: 3 Vokabeln erkannt, 1 Zeile übersprungen');
    await t.getByRole('button', { name: 'Liste speichern' }).click();
    pruef(await warte(async () => (await t.locator('.sp-liste').count()) === 1), 'Liste erscheint in der Übersicht');
    const L = sql(`select id from vokabel_liste where thema_id = '${THEMA}' and user_id = '${T}'`);
    pruef(sql(`select jsonb_array_length(eintraege) from vokabel_liste where id = ${L || 0}`) === '3', 'gespeichert mit 3 Vokabeln');
    pruef((await t.locator('.sp-liste [data-faellig]').getAttribute('data-faellig')) === '6', 'heute fällig: 6 (3 Wörter × 2 Richtungen)');

    console.log('3 Abfrage Deutsch → Spanisch');
    pruef((await t.locator('select[aria-label="Richtung der Abfrage"]').inputValue()) === 'zurueck', 'Vorgabe: Deutsch → Spanisch');
    await t.locator('.sp-liste').getByRole('button', { name: 'Abfragen' }).click();
    await t.waitForSelector('.sp-abfrage', { timeout: 10000 });
    pruef((await frage(t)) === 'die Schultasche', 'erste Karte: die Schultasche');
    let r = await antworten(t, 'La Mochila');
    pruef(r.urteil === 'richtig', 'richtig (Groß/klein egal): ' + r.text);
    pruef((await t.locator('.sp-leiter').getAttribute('data-fach')) === '2', 'Leitner: Fach 2');
    pruef(sql(`select fach from vokabel_stand where user_id = '${T}' and liste_id = ${L} and richtung = 'zurueck' and eintrag_id = (select e->>'id' from vokabel_liste, jsonb_array_elements(eintraege) e where id = ${L} and e->>'wort' = 'la mochila')`) === '2', 'vokabel_stand: Fach 2');
    await weiter(t);
    pruef((await frage(t)) === 'der Bleistift', 'zweite Karte: der Bleistift');
    pruef((await t.locator('.sp-tasten button').allInnerTexts()).join('').includes('á'), 'Sonderzeichen-Leiste mit á');
    r = await antworten(t, 'el lapiz');
    pruef(r.urteil === 'fast', 'Akzent fehlt → fast richtig');
    pruef(r.text.includes('Akzent') && r.text.includes('el lápiz'), 'Hinweis mit richtiger Schreibweise: ' + r.text.replace(/\n/g, ' '));
    pruef((await t.locator('.sp-leiter').getAttribute('data-fach')) === '1', 'fast richtig: Fach bleibt 1');
    await weiter(t);
    pruef((await frage(t)) === 'sprechen / reden', 'dritte Karte: sprechen / reden');
    r = await antworten(t, 'cantar');
    pruef(r.urteil === 'falsch' && r.text.includes('hablar'), 'falsch, Lösung „hablar“');
    pruef(await warte(async () => sql(`select count(*) from fehlerheft where user_id = '${T}' and schluessel like 'vokabel:${L}:%' and not erledigt and loesung = 'hablar' and deine = 'cantar'`) === '1', 5000), 'falsches Wort im Fehlerheft');
    await weiter(t);
    pruef((await frage(t)) === 'sprechen / reden' && (await t.locator('.sp-zwischen .sp-klein').first().textContent()) === 'Nochmal', 'falsches Wort kommt am Ende nochmal');
    // Sonderzeichen-Leiste setzt an der Schreibmarke ein
    await t.locator('.sp-eingabe').fill('habl');
    await t.locator('.sp-tasten button', { hasText: 'á' }).click();
    pruef((await t.locator('.sp-eingabe').inputValue()) === 'hablá', 'Taste setzt „á“ an der Schreibmarke ein');
    r = await antworten(t, 'hablar');
    pruef(r.urteil === 'richtig', 'im zweiten Versuch richtig');
    await weiter(t);
    pruef((await t.locator('.sp-abfrage[data-fertig]').innerText()).includes('1 richtig, 1 fast richtig, 1 falsch'), 'Runde geschafft: 1 richtig, 1 fast, 1 falsch');

    console.log('4 Neu laden: Lernstand gemerkt');
    await t.reload();
    await t.waitForSelector('.sp-liste', { timeout: 15000 });
    const fach = async (n) => (await t.locator(`.sp-liste .sp-fach[data-fach="${n}"] b`).innerText()).trim();
    pruef((await fach(0)) === '3' && (await fach(1)) === '2' && (await fach(2)) === '1', `Fächer: neu 3, Fach 1: 2, Fach 2: 1 (${await fach(0)}/${await fach(1)}/${await fach(2)})`);
    pruef((await t.locator('.sp-liste [data-faellig]').getAttribute('data-faellig')) === '3', 'heute fällig: 3 (nur noch Spanisch → Deutsch)');
    await t.locator('.sp-liste').getByRole('button', { name: 'Abfragen' }).click();
    pruef(await warte(async () => (await t.locator('.sp-uebersicht .meldung').count()) === 1, 5000), 'Deutsch → Spanisch: heute nichts mehr fällig');
    await t.locator('select[aria-label="Richtung der Abfrage"]').selectOption('hin');
    await t.locator('.sp-liste').getByRole('button', { name: 'Abfragen' }).click();
    await t.waitForSelector('.sp-abfrage', { timeout: 10000 });
    pruef((await frage(t)) === 'la mochila', 'Spanisch → Deutsch: erste Karte la mochila');
    r = await antworten(t, 'Schultasche');
    pruef(r.urteil === 'richtig', 'Artikel optional: „Schultasche“ zählt');
    await t.getByRole('button', { name: 'Beenden' }).click();

    console.log('5 Konjugation');
    await t.getByRole('button', { name: 'Neues Verb' }).click();
    await t.locator('#sp-verb').fill('tener');
    const gewaehlt = await t.locator('.sp-formular .sp-chip[aria-pressed="true"]').allInnerTexts();
    pruef(gewaehlt.join(',') === 'Presente,Indefinido', 'Zeiten vorausgewählt: ' + gewaehlt.join(','));
    await t.getByRole('button', { name: 'Tabelle erzeugen' }).click();
    pruef(await warte(async () => sql(`select count(*) from verb_tabelle where thema_id = '${THEMA}' and user_id = '${T}' and verb = 'tener'`) === '1'), 'KI (Mock) hat „tener“ gespeichert');
    pruef(sql(`select zeiten->0->'formen'->>1 from verb_tabelle where thema_id = '${THEMA}' and verb = 'tener'`) === 'tienes', 'gespeicherte Form: tú tienes');
    await t.reload();
    await t.locator('.sp-verb-knopf', { hasText: 'tener' }).click();
    await t.waitForSelector('.sp-konjugation', { timeout: 10000 });
    pruef((await t.locator('.sp-tabelle thead th').allTextContents()).map((x) => x.trim()).slice(1).join(',') === 'Presente,Indefinido', 'Tabelle: Presente und Indefinido');
    const feld = (z, p) => t.locator(`td[data-feld="${z}:${p}"]`);
    const presente = ['tengo', 'tenes', 'tiene', 'tenemos', 'teneis', ''];
    const indefinido = ['tuve', 'tuviste', 'tuvo', 'tuvimos', 'tuvisteis', 'tuvieron'];
    for (let p = 0; p < 6; p++) {
      await feld(0, p).locator('input').fill(presente[p]);
      await feld(1, p).locator('input').fill(indefinido[p]);
    }
    await t.locator('.sp-konjugation').getByRole('button', { name: 'Prüfen' }).click();
    pruef((await feld(0, 0).getAttribute('class')) === 'sp-feld-richtig', 'yo tengo: richtig');
    pruef((await feld(0, 1).getAttribute('class')) === 'sp-feld-falsch' && (await feld(0, 1).locator('.sp-korrektur').innerText()).includes('tienes'), 'tú tenes: falsch, Korrektur „tienes“');
    pruef((await feld(0, 4).getAttribute('class')) === 'sp-feld-fast', 'vosotros teneis: Akzent fehlt');
    pruef((await feld(0, 5).getAttribute('class')) === 'sp-feld-falsch', 'leeres Feld: falsch');
    pruef((await t.locator('[data-ergebnis]').innerText()).trim() === '9 / 12', '9 von 12 richtig');
    pruef((await t.locator('.sp-regel').count()) === 1 && (await t.locator('.sp-regel').innerText()).includes('P106 e → ie'), 'Regel nur zur Zeit mit Fehlern (Presente)');

    console.log('6 Ohne Schalter (p106.n)');
    const n = await login(b, 'p106.n', PW);
    seiten.push(n);
    await n.goto(B + THEMENSEITE);
    await n.waitForSelector('.kacheln', { timeout: 15000 });
    pruef((await n.locator('.sp-einstieg').count()) === 0, 'Themen-Seite: kein Einstieg');
    await n.goto(B + LERNSEITE);
    await n.waitForSelector('.bk-seite, .ansichten', { timeout: 15000 });
    pruef((await n.locator('.sp-einstieg-link').count()) === 0, 'Lernseite: kein Link');
    await n.goto(B + TRAINER);
    pruef((await n.locator('[data-abgeschaltet]').count()) === 1, '/sprachen/… ist abgeschaltet');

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

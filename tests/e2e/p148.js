// p148 · Anschaulich (Paket A1): Grafik-Bausteine „geometrie“ (Schalter mathe_interaktiv) und „diagramm“
// (Schalter faecher_bausteine) – components/bloecke/Anschaulich.tsx, components/zeichnung/Zeichnungen.tsx, lib/bloecke.ts.
// Gruppen-Lernstoff per SQL (Fach mathematik), zwei eigene Personen: p148.t (Tester, Gruppen-Admin), p148.n (kein Tester)
// 1 Lernseite (Schalter an): Skizze als SVG; Schritt für Schritt: „Weiter“ blendet Strecke + Winkel ein, Text je Schritt,
//   „Von vorn“; Frage „Wie groß ist α?“: leer → Hinweis, 40 → falsch (Fehlerheft-Eintrag), „Lösung zeigen“, Nochmal, 37° → richtig (abgehakt)
// 2 Diagramm: Balken ohne Zahlen mit Skala, Auswahl-Frage falsch/richtig; Zeitstrahl mit offener Leitfrage (Auflösung aufdecken)
// 3 Screenshots Lernseite hell, dunkel, Handy (390 px: kein waagrechtes Scrollen)
// 4 Ohne Schalter (p148.n): beide als Text (mit Frage und Lösung), keine Grafik-Übung, kein Fehler
// 5 Baukasten (p148.t): Palette zeigt „Geometrie-Skizze“ und „Diagramm“, Felder des Geometrie-Bausteins, Screenshot
// 6 KI-Seitenbau (Lehrerin, Mock „P148BILD“): Prompt beschreibt geometrie/diagramm (Physik-Funktion, 1–2 Grafiken);
//   gebaute Seite hat einen geometrie- und einen diagramm-Block, die kaputte Skizze fällt weg
// Am Ende: Personen, Gruppe, Thema, Seiten, KI-Aufträge weg; Schalter-Stufen wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
const SHOTS = process.env.P148_BILDER || path.join(__dirname, 'shots');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2, ...opt });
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
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

const SCHALTER = ['mathe_interaktiv', 'faecher_bausteine'];
const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = [['p148.t', true], ['p148.n', false]];
const THEMA = 'mathematik/p148-gruppe';
const SEITE = `/${THEMA}/p148-bilder`;
const KI_THEMA = 'mathematik/lineare-funktionen';
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const STUFEN_VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const VOR_SEITEN = Number(sql(`select coalesce(max(id), 0) from stoff_seite`));
const VOR_AUFTRAG = Number(sql(`select coalesce(max(id), 0) from ki_auftrag`));

const P = (name, x, y, schritt = 0) => ({ name, x, y, zeigen: true, schritt });
const BL = [
  { id: 'p148-u', typ: 'ueberschrift', text: 'P148 Grafiken' },
  {
    id: 'p148-geo', typ: 'geometrie', titel: 'P148 Dreieck', notiz: 'P148 Angabe: β = 53°',
    punkte: [P('A', 0, 0), P('B', 4, 0), P('C', 4, 3)],
    strecken: [
      { von: 'A', bis: 'B', label: 'a = 4 cm', gestrichelt: false, schritt: 0 },
      { von: 'B', bis: 'C', label: 'b = 3 cm', gestrichelt: false, schritt: 0 },
      { von: 'A', bis: 'C', label: 'c = 5 cm', gestrichelt: false, schritt: 1 },
    ],
    polygone: [{ ecken: ['A', 'B', 'C'], gefuellt: true, schritt: 2 }],
    rechte_winkel: [{ scheitel: 'B', a: 'A', b: 'C', schritt: 0 }],
    winkel: [{ scheitel: 'A', a: 'B', b: 'C', label: 'α', schritt: 2 }],
    kreise: [], massstabsgetreu: false,
    schrittTexte: ['P148-S0 Zwei Seiten im rechten Winkel.', 'P148-S1 Die Hypotenuse c.', 'P148-S2 Der Winkel α bei A.'],
    frage: { text: 'P148 Wie groß ist α?', antwort: '37', toleranz: 1, einheit: '°', auswahl: [], richtig: 0, erklaerung: 'P148-E α + β = 90°' },
  },
  {
    id: 'p148-dia', typ: 'diagramm', art: 'balken', titel: 'P148 Einwohner', text: 'P148 Lies an der Skala ab.',
    werte: [{ label: '2000', wert: 8 }, { label: '2010', wert: 8.4 }, { label: '2020', wert: 8.9 }], einheit: 'Mio.', werteZeigen: false,
    ereignisse: [], schritte: [], min: 0, max: 10, markierungen: [], bereiche: [], quelle: 'P148 Beispielzahlen',
    frage: { text: 'P148 In welchem Jahr waren es am meisten?', antwort: '', toleranz: 0, einheit: '', auswahl: ['2000', '2010', '2020'], richtig: 2, erklaerung: 'P148-D Der längste Balken.' },
  },
  {
    id: 'p148-zeit', typ: 'diagramm', art: 'zeitstrahl', titel: 'P148 Zeitstrahl', text: '',
    werte: [], einheit: '', werteZeigen: true, ereignisse: [{ zeit: '1914', text: 'P148 Kriegsbeginn' }, { zeit: '1918', text: 'P148 Kriegsende' }], schritte: [], min: 0, max: 10, markierungen: [], bereiche: [], quelle: '',
    frage: { text: 'P148 Was fällt dir an den Jahren auf?', antwort: '', toleranz: 0, einheit: '', auswahl: [], richtig: 0, erklaerung: 'P148-Z Vier Jahre Krieg.' },
  },
];

function aufraeumen() {
  sql(`delete from fehlerheft where user_id like 'p148_%';
    delete from seitenaufruf where thema_id like '%/p148-%';
    delete from seiten_ansicht where seite_id in (select id from stoff_seite where slug like 'p148-%');
    delete from stoff_seite_version where seite_id in (select id from stoff_seite where slug like 'p148-%');
    delete from stoff_seite where slug like 'p148-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p148-gruppe';
    delete from klasse where name = 'p148-Lerngruppe';
    delete from ki_einwilligung where user_id like 'p148_%';
    delete from "user" where username like 'p148.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, k, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator(`select[name="stufe-${k}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'aus' : 'alle');
    await admin.locator(`tr[data-schalter="${k}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${k}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${k}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

/** jede Grafik der Seite einzeln (die Lernseite scrollt in einem eigenen Bereich – ganze Seite zeigt nur den Anfang) */
async function grafikBilder(p, name) {
  const liste = p.locator('[data-bild]');
  for (let i = 0; i < (await liste.count()); i++) {
    const el = liste.nth(i);
    await el.scrollIntoViewIfNeeded();
    await el.screenshot({ path: path.join(SHOTS, `${name}-${i + 1}-${await el.getAttribute('data-bild')}${(await el.getAttribute('data-art')) ? '-' + (await el.getAttribute('data-art')) : ''}.png`) });
  }
}
const linien = (g) => g.locator('svg.tz-svg line').count();

(async () => {
  aufraeumen();
  fs.mkdirSync(SHOTS, { recursive: true });
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P148', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const T = uid('p148.t'), N = uid('p148.n');
  // Profi-Modus: volle Palette (Schüler:innen beginnen sonst im Einfach-Modus)
  sql(`update "user" set baukasten_modus = 'profi' where id = '${uid('p148.t')}'`);
  sql(`insert into ki_einwilligung (user_id, version) values ('${T}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p148-Lerngruppe', '2026/27', 'P148-BILD', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${N}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p148-gruppe', 'P148 Gruppenstoff', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, true)`);
  const SID = sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von, ansicht_vorschlag)
    values ('${THEMA}', 'p148-bilder', 'P148 Grafiken', '', '', '${JSON.stringify(BL).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}', 'kapitel') returning id`).split('\n')[0];

  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    for (const k of SCHALTER) await stufe(admin, k, 'tester');

    console.log('1 Geometrie-Skizze');
    const t = await login(b, 'p148.t', PW);
    seiten.push(t);
    await t.goto(B + SEITE);
    await t.waitForSelector('[data-bild="geometrie"] svg.tz-svg', { timeout: 15000 }); await t.waitForLoadState('networkidle').catch(() => {});
    const geo = t.locator('[data-bild="geometrie"]');
    pruef((await geo.locator('svg').getAttribute('aria-label')).includes('A, B, C'), 'SVG mit Beschreibung (aria-label)');
    pruef((await geo.innerText()).includes('P148 Angabe') && (await geo.innerText()).includes('nicht maßstabsgetreu'), 'Angabe und Hinweis „Skizze“');
    pruef(await linien(geo) === 2 && (await geo.locator('polygon').count()) === 0, 'Stufe 0: zwei Strecken, noch kein Dreieck');
    pruef((await geo.locator('.bild-stufe').innerText()).includes('P148-S0'), 'Text zu Stufe 0');
    await geo.getByRole('button', { name: 'Weiter (Schritt 1 von 2)' }).click();
    pruef(await warte(async () => (await linien(geo)) === 3), 'Weiter: Hypotenuse kommt dazu');
    pruef((await geo.locator('.bild-stufe').innerText()).includes('P148-S1') && (await geo.locator('.tz-neu').count()) >= 1, 'Text zu Schritt 1, neue Teile blenden ein (.tz-neu)');
    await geo.getByRole('button', { name: 'Weiter (Schritt 2 von 2)' }).click();
    pruef(await warte(async () => (await geo.locator('polygon').count()) === 1 && (await geo.innerText()).includes('α')), 'Schritt 2: Fläche und Winkel α');
    pruef((await geo.locator('.bild-stufe').innerText()).includes('Fertig aufgebaut'), '„Fertig aufgebaut“');
    await geo.getByRole('button', { name: 'Von vorn' }).click();
    pruef(await warte(async () => (await linien(geo)) === 2), 'Von vorn: wieder Stufe 0');
    await geo.getByRole('button', { name: 'Alles zeigen' }).click();
    pruef(await warte(async () => (await geo.getAttribute('data-stufe')) === '2'), 'Alles zeigen: Stufe 2');

    const feld = geo.getByLabel('Deine Antwort');
    await geo.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await geo.locator('.meldung.fehler').innerText().catch(() => '')).includes('zuerst antworten')), 'leer: „Bitte zuerst antworten“');
    await feld.fill('40');
    await geo.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await geo.locator('.bild-frage').getAttribute('data-ergebnis')) === 'falsch'), '40 → falsch');
    pruef(await warte(() => sql(`select count(*) from fehlerheft where user_id = '${T}' and quelle = 'seite:${SID}' and not erledigt and deine = '40'`) === '1', 8000), 'falsche Antwort im Fehlerheft');
    await geo.getByRole('button', { name: 'Lösung zeigen' }).click();
    pruef((await geo.locator('.bk-erklaerung').innerText()).includes('37 °') && (await geo.locator('.bk-erklaerung').innerText()).includes('P148-E'), 'Lösung „37 ° (± 1)“ mit Erklärung');
    await t.screenshot({ path: path.join(SHOTS, 'p148-geometrie-falsch.png'), fullPage: true });
    await geo.getByRole('button', { name: 'Nochmal' }).click();
    await feld.fill('37,5°');
    await feld.press('Enter');
    pruef(await warte(async () => (await geo.locator('.bild-frage').getAttribute('data-ergebnis')) === 'richtig'), '37,5° (Toleranz 1, mit Einheit) → richtig');
    pruef(await warte(() => sql(`select count(*) from fehlerheft where user_id = '${T}' and quelle = 'seite:${SID}' and erledigt`) === '1', 8000), 'Fehlerheft-Eintrag abgehakt');

    console.log('2 Diagramm');
    const dia = t.locator('[data-bild="diagramm"][data-art="balken"]');
    pruef((await dia.locator('.tz-skala em').count()) >= 3 && !(await dia.locator('.tz-balken').innerText()).includes('8,9'), 'Balken ohne Zahlen, mit Skala');
    pruef((await dia.innerText()).includes('Quelle: P148 Beispielzahlen'), 'Quelle steht darunter');
    await dia.getByRole('radio', { name: /2010/ }).click();
    await dia.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await dia.locator('.bild-frage').getAttribute('data-ergebnis')) === 'falsch' && (await dia.locator('.bk-antwort.falsch').count()) === 1), 'Auswahl 2010 → falsch');
    await dia.getByRole('button', { name: 'Nochmal' }).click();
    await dia.getByRole('radio', { name: /2020/ }).click();
    await dia.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await dia.locator('.bk-antwort.richtig').count()) === 1 && (await dia.innerText()).includes('P148-D')), '2020 → richtig, mit Erklärung');
    const zeit = t.locator('[data-bild="diagramm"][data-art="zeitstrahl"]');
    pruef((await zeit.locator('.tz-zeit li').count()) === 2 && (await zeit.locator('.bild-frage[data-frage="offen"]').count()) === 1, 'Zeitstrahl mit offener Leitfrage');
    await zeit.getByRole('button', { name: 'Auflösung zeigen' }).click();
    pruef((await zeit.innerText()).includes('P148-Z'), 'Auflösung aufgedeckt');

    console.log('3 Screenshots');
    await t.goto(B + SEITE);
    await t.waitForSelector('[data-bild="geometrie"] svg.tz-svg', { timeout: 15000 }); await t.waitForLoadState('networkidle').catch(() => {});
    await t.locator('[data-bild="geometrie"]').getByRole('button', { name: /Weiter/ }).click();
    await t.waitForTimeout(700);
    await t.locator('[data-bild="geometrie"]').scrollIntoViewIfNeeded();
    await t.screenshot({ path: path.join(SHOTS, 'p148-lernseite-hell.png'), fullPage: true });
    await grafikBilder(t, 'p148-hell');
    const kekse = await t.context().cookies();
    const d = await neu(b, { colorScheme: 'dark' });
    await d.context().addCookies(kekse);
    await d.goto(B + SEITE);
    await d.waitForSelector('[data-bild="geometrie"] svg.tz-svg', { timeout: 15000 }); await d.waitForLoadState('networkidle').catch(() => {});
    await d.locator('[data-bild="diagramm"][data-art="balken"]').getByRole('radio', { name: /2020/ }).click();
    await d.locator('[data-bild="diagramm"][data-art="balken"]').getByRole('button', { name: 'Prüfen' }).click();
    await d.waitForTimeout(500);
    await d.screenshot({ path: path.join(SHOTS, 'p148-lernseite-dunkel.png'), fullPage: true });
    await grafikBilder(d, 'p148-dunkel');
    seiten.push(d);
    const h = await neu(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await h.context().addCookies(kekse);
    await h.goto(B + SEITE);
    await h.waitForSelector('[data-bild="geometrie"] svg.tz-svg', { timeout: 15000 }); await h.waitForLoadState('networkidle').catch(() => {});
    await h.waitForTimeout(500);
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 392, `Handy: kein waagrechtes Scrollen (${breit} px)`);
    await h.screenshot({ path: path.join(SHOTS, 'p148-lernseite-handy.png'), fullPage: true });
    await grafikBilder(h, 'p148-handy');
    seiten.push(h);

    console.log('4 Ohne Schalter: Text');
    const n = await login(b, 'p148.n', PW);
    seiten.push(n);
    await n.goto(B + SEITE);
    await n.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await n.locator('[data-bild]').count()) === 0, 'keine Grafik-Übung');
    pruef((await n.locator('[data-mathe="text"][data-typ="geometrie"]').count()) === 1 && (await n.locator('.fb-ersatz[data-ersatz="diagramm"]').count()) === 2, 'Geometrie und zwei Diagramme als Text');
    const txt = await n.locator('.bk-seite').innerText();
    pruef(txt.includes('Strecke AB: a = 4 cm') && txt.includes('P148 Wie groß ist α?') && txt.includes('Lösung: 37 °'), 'Geometrie-Text: Strecken, Frage und Lösung');
    pruef(txt.includes('2020: 8,9 Mio.') && txt.includes('1914: P148 Kriegsbeginn'), 'Diagramm-Text: Werte und Ereignisse');

    console.log('5 Baukasten');
    await t.goto(B + '/baukasten/' + SID);
    await t.waitForSelector('.bkx-blatt [data-puck-component="p148-geo"]', { timeout: 60000 });
    const pal = await t.locator('.bkx-palette .bkx-pal').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);
    pruef(pal.includes('geometrie') && pal.includes('diagramm'), 'Palette: geometrie und diagramm');
    const palText = await t.locator('.bkx-palette').innerText();
    pruef(palText.includes('Geometrie-Skizze') && palText.includes('Diagramm'), 'Palette: Namen „Geometrie-Skizze“ und „Diagramm“');
    pruef((await t.locator('.bkx-blatt [data-puck-component="p148-geo"] svg.tz-svg').count()) === 1, 'Vorschau im Baukasten zeichnet die Skizze');
    await t.locator('.bkx-blatt [data-puck-component="p148-geo"]').click();
    await t.waitForTimeout(600);
    const felder = await t.locator('body').innerText();
    pruef(felder.includes('Punkte (Koordinaten frei wählbar') && felder.includes('Frage zur Grafik'), 'Felder: Punkte und Frage zur Grafik');
    await t.screenshot({ path: path.join(SHOTS, 'p148-editor.png') });
    await t.locator('.bkx-blatt [data-puck-component="p148-dia"]').click();
    await t.waitForTimeout(600);
    const dfelder = await t.locator('body').innerText();
    pruef(dfelder.includes('Werte (Balken/Kreis)') && !dfelder.includes('Ereignisse (Zeitstrahl'), 'Diagramm-Felder passend zur Art (Balken: Werte, kein Zeitstrahl)');
    await t.screenshot({ path: path.join(SHOTS, 'p148-editor-diagramm.png') });

    console.log('6 KI-Seitenbau (Mock P148BILD)');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    await l.goto(`${B}/unterricht/stoff/thema/${KI_THEMA}`);
    await l.locator('details.ns-genau').evaluate((x) => { x.open = true; });
    await l.locator('#ki-vorlage').selectOption('stoff');
    for (const box of await l.locator('.material-wahl').first().locator('input[name=material]').all()) if (await box.isChecked()) await box.uncheck();
    for (const box of await l.locator('input[name=dazu]').all()) if (await box.isChecked()) await box.uncheck();
    await l.fill('#ki-auftrag', 'P148BILD eine Seite zum Pythagoras mit Grafik.');
    await l.getByRole('button', { name: /Seite bauen lassen/ }).click();
    pruef(await warte(() => sql(`select count(*) from stoff_seite where id > ${VOR_SEITEN} and titel = 'P148 Grafik-Seite'`) === '1', 60000), 'Seite „P148 Grafik-Seite“ gebaut');
    const typen = sql(`select string_agg(b->>'typ', ',') from stoff_seite, jsonb_array_elements(bloecke) b where id > ${VOR_SEITEN} and titel = 'P148 Grafik-Seite'`);
    pruef(typen === 'ueberschrift,geometrie,diagramm', `Bausteine: ${typen} (kaputte Skizze weg)`);
    pruef(sql(`select b->>'werteZeigen' from stoff_seite, jsonb_array_elements(bloecke) b where id > ${VOR_SEITEN} and titel = 'P148 Grafik-Seite' and b->>'typ' = 'diagramm'`) === 'true', 'fehlende Felder des Diagramms ergänzt');
    const prompt = JSON.parse(fs.readFileSync(path.join(__dirname, 'mock-p148.json'), 'utf8')).texte;
    pruef(prompt.includes('- diagramm:') && prompt.includes('höchstens 1–2 große Grafiken'), 'Prompt: Diagramm und „höchstens 1–2 große Grafiken“');
    pruef(prompt.includes('"geometrie"') && prompt.includes('Physik: Die Variable heißt immer x'), 'Prompt: geometrie im Schema, Funktion für Physik erklärt');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    sql(`delete from ki_auftrag where id > ${VOR_AUFTRAG}`);
    sql(`delete from stoff_seite_version where seite_id in (select id from stoff_seite where id > ${VOR_SEITEN} and titel = 'P148 Grafik-Seite')`);
    sql(`delete from stoff_seite where id > ${VOR_SEITEN} and titel = 'P148 Grafik-Seite'`);
    aufraeumen();
    for (const k of SCHALTER) {
      if (STUFEN_VORHER[k]) sql(`update funktion_schalter set stufe = '${STUFEN_VORHER[k]}' where schluessel = '${k}'`);
      else sql(`delete from funktion_schalter where schluessel = '${k}'`);
    }
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

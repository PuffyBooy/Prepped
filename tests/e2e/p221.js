// p221 · ER-Diagramm (Schalter „er_diagramm“): Diagramm, Relationenmodell, CREATE TABLE, Tabellen üben und prüfen
//   lib/code/er-baustein.ts, lib/code/er-vergleich.ts, components/bloecke/ErDiagramm.tsx, lib/baukasten/er-felder.tsx
// 1 Lernseite (Blöcke per SQL), Modus „zeigen“: Entitäten und Rauten mit 1/n/m, Ansichten umschalten (Relationenmodell
//   mit unterstrichenem Primärschlüssel und #Fremdschlüssel, CREATE TABLE)
// 2 Modus „tabellen“: Ansichten gesperrt; SQL ohne Fremdschlüssel → Hinweis je Tabelle; SQL-Fehler mit Zeile; Tipp;
//   Lösung erst nach 3 Versuchen; Lösung übernehmen → alles grün, Ansichten frei; SQL bleibt nach Neuladen
// 3 Handy (390 px, dunkel): kein waagrechtes Scrollen der Seite, Diagramm scrollt im Kasten; Screenshots hell/dunkel
// 4 Baukasten (Admin): Palette „Informatik“ mit ER-Diagramm, Vorschau interaktiv
// 5 Schalter aus: Text-Ersatz, nicht in der Palette
// Am Ende: Bausteine weg, Schalter wie vorher (bzw. tester).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P221_BILDER || path.join(__dirname, 'shots');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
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
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const K = 'er_diagramm';
const VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
fs.mkdirSync(SHOTS, { recursive: true });

const ENT = [
  { id: 'klasse', name: 'Klasse', attribute: [{ name: 'KlasseID', typ: 'integer', pk: true }, { name: 'Bezeichnung', typ: 'varchar(10)', pk: false }] },
  { id: 'schueler', name: 'Schueler', attribute: [{ name: 'SchuelerID', typ: 'integer', pk: true }, { name: 'Nachname', typ: 'varchar(50)', pk: false }] },
  { id: 'fach', name: 'Fach', attribute: [{ name: 'FachID', typ: 'integer', pk: true }, { name: 'Bezeichnung', typ: 'varchar(50)', pk: false }] },
];
const BEZ = [
  { id: 'besucht', name: 'besucht', von: 'klasse', nach: 'schueler', kardinalitaet: '1:n' },
  { id: 'belegt', name: 'belegt', von: 'schueler', nach: 'fach', kardinalitaet: 'n:m', attribute: [{ name: 'Note', typ: 'integer', pk: false }] },
];
const P221_BLOECKE = JSON.stringify([
  { id: 'p221-zeigen', typ: 'er', titel: 'P221 Schule zeigen', text: 'P221 So sieht das Modell aus.', entitaeten: ENT, beziehungen: BEZ, modus: 'zeigen', tipps: [] },
  {
    id: 'p221-ueben', typ: 'er', titel: 'P221 Schule üben', text: 'P221 Schreib die Tabellen.', entitaeten: ENT, beziehungen: BEZ, modus: 'tabellen',
    tipps: ['P221 Tipp eins: jede Entität eine Tabelle.', 'P221 Tipp zwei.'],
  },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p221%'), '[]'::jsonb) where ${SEITE_SQL}`);

const OHNE_FK = `create table klasse (klasseid integer primary key, bezeichnung varchar(10));
create table schueler (schuelerid integer primary key, nachname varchar(50), klasseid integer);
create table fach (fachid integer primary key, bezeichnung varchar(50));
create table belegt (schuelerid integer references schueler, fachid integer references fach, note integer, primary key (schuelerid, fachid));
`;

async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p190)
  for (const aktion of ['wieder', 'test']) {
    const z = admin.locator(`#schalter-fertig tr[data-schalter="${K}"] [data-aktion="${aktion}"]`);
    if (!(await z.count())) continue;
    await z.locator('button').first().click();
    await z.locator('button[data-bestaetigen]').click();
    await z.waitFor({ state: 'detached', timeout: 10000 });
  }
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
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2400 });
  await p.waitForTimeout(400);
  await el.screenshot({ path: path.join(SHOTS, name) });
  await p.setViewportSize(vp);
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);
const rueck = (sec) => sec.locator('[data-er="rueckmeldung"]').innerText();

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P221_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Zeigen: Diagramm und Ansichten');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + SEITE);
    await s.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('prepped-er:p221')) localStorage.removeItem(k); });
    await s.reload();
    const z = s.locator('section.er-baustein[data-er-modus="zeigen"][data-bereit]');
    await z.waitFor({ timeout: 15000 });
    pruef((await s.locator('section.er-baustein').count()) === 2, 'zwei ER-Bausteine');
    pruef((await z.locator('[data-er-entitaet]').count()) === 3, 'drei Entitäten');
    pruef((await z.locator('[data-er-beziehung] polygon.er-raute').count()) === 2, 'zwei Rauten');
    const kard = await z.locator('[data-er-beziehung="belegt"] [data-er="kard"]').allTextContents();
    pruef(kard.join(',') === 'n,m', `n:m beschriftet mit n und m (${kard})`);
    const kard1 = await z.locator('[data-er-beziehung="besucht"] [data-er="kard"]').allTextContents();
    pruef(kard1.join(',') === '1,n', `1:n beschriftet mit 1 und n (${kard1})`);
    pruef((await z.locator('[data-er-entitaet="Schueler"] [data-pk]').textContent()) === 'SchuelerID', 'Primärschlüssel im Kasten markiert');
    await bild(s, z, 'p221-zeigen-hell.png');
    await z.locator('[data-er-ansicht="modell"]').click();
    const modell = await z.locator('[data-er="modell"]').innerText();
    pruef(modell.includes('Schueler(SchuelerID, Nachname, #KlasseID)') && modell.includes('Belegt(#SchuelerID, #FachID, Note)'), `Relationenmodell („${modell.replace(/\n/g, ' | ')}“)`);
    pruef((await z.locator('[data-er-tabelle="Belegt"] .er-pk').count()) === 2, 'Belegt: zusammengesetzter Primärschlüssel unterstrichen');
    await z.locator('[data-er-ansicht="sql"]').click();
    const ct = await z.locator('[data-er="sql"]').innerText();
    pruef(ct.includes('CREATE TABLE Belegt') && ct.includes('PRIMARY KEY (SchuelerID, FachID)') && ct.includes('KlasseID') && ct.includes('REFERENCES Klasse(KlasseID)'), 'CREATE TABLE mit Schlüsseln');
    await z.locator('[data-er-ansicht="diagramm"]').click();
    pruef(await z.locator('[data-er="diagramm"] svg').isVisible(), 'zurück zum Diagramm');

    console.log('2 Tabellen üben');
    const u = s.locator('section.er-baustein[data-er-modus="tabellen"][data-bereit]');
    pruef(await u.locator('[data-er-ansicht="modell"]').isDisabled() && await u.locator('[data-er-ansicht="sql"]').isDisabled(), 'Relationenmodell und CREATE TABLE gesperrt');
    await u.locator('[data-er="feld"]').fill(OHNE_FK);
    await u.locator('[data-er="pruefen"]').click();
    await u.locator('[data-er="ergebnis"]').waitFor({ timeout: 60000 });
    let r = await rueck(u);
    pruef(r.includes('3 von 4 Tabellen stimmen'), `3 von 4 Tabellen („${r.split('\n')[0]}“)`);
    pruef(r.includes('Fremdschlüssel „Schueler.KlasseID → Klasse“ fehlt'), 'Hinweis: Fremdschlüssel fehlt');
    pruef((await u.locator('[data-er-tabelle="Schueler"]').getAttribute('data-ok')) === '0' && (await u.locator('[data-er-tabelle="Belegt"]').getAttribute('data-ok')) === '1', 'je Tabelle markiert');
    await u.locator('[data-er="feld"]').fill('create table klasse (klasseid integer primary key);\ncreate tabel x (a int);\n');
    await u.locator('[data-er="pruefen"]').click();
    pruef(await warte(async () => (await rueck(u)).includes('SQL-Fehler in Zeile 2'), 20000), `SQL-Fehler mit Zeile („${(await rueck(u)).split('\n').slice(0, 2).join(' ')}“)`);
    r = await rueck(u);
    pruef(r.includes('keine Tabelle angelegt'), 'nach SQL-Fehler: Hinweis, dass nichts angelegt wurde');
    await u.locator('[data-er="tipp"]').click();
    pruef((await u.locator('.er-tipp').innerText()).includes('P221 Tipp eins'), 'Tipp 1 aufgedeckt');
    pruef(await u.locator('[data-er="loesung"]').isDisabled(), 'Lösung noch gesperrt');
    await u.locator('[data-er="pruefen"]').click();
    await s.waitForTimeout(400);
    await warte(async () => !(await u.locator('[data-er="pruefen"]').isDisabled()), 20000);
    pruef(!(await u.locator('[data-er="loesung"]').isDisabled()), 'nach 3 Versuchen: Lösung frei');
    await u.locator('[data-er="loesung"]').click();
    pruef((await u.locator('[data-er="loesung-sql"]').innerText()).includes('CREATE TABLE Klasse'), 'Lösung zeigt CREATE TABLE');
    await u.locator('[data-er="uebernehmen"]').click();
    await u.locator('[data-er="pruefen"]').click();
    pruef(await warte(async () => (await rueck(u)).includes('Alle Tabellen stimmen'), 20000), 'Lösung: alle Tabellen stimmen');
    pruef(!(await u.locator('[data-er-ansicht="modell"]').isDisabled()), 'Ansichten danach frei');
    await bild(s, u, 'p221-ueben-hell.png');
    await u.locator('[data-er="feld"]').fill(OHNE_FK);
    await s.reload();
    await u.waitFor();
    pruef(await warte(async () => (await u.locator('[data-er="feld"]').inputValue()) === OHNE_FK, 5000), 'eigenes SQL bleibt nach dem Neuladen');

    console.log('3 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
    seiten.push(h);
    await h.goto(B + SEITE);
    const hz = h.locator('section.er-baustein[data-er-modus="zeigen"][data-bereit]');
    await hz.waitFor();
    const hu = h.locator('section.er-baustein[data-er-modus="tabellen"][data-bereit]');
    await hu.locator('[data-er="pruefen"]').click();
    await hu.locator('[data-er="ergebnis"]').waitFor({ timeout: 60000 });
    const sw = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(sw <= 391, `Handy: kein waagrechtes Scrollen (${sw} px)`);
    const fl = await hz.locator('[data-er="diagramm"]').evaluate((e) => ({ c: e.clientWidth, s: e.scrollWidth }));
    pruef(fl.c <= 390 && fl.s >= fl.c, `Diagramm bleibt im Kasten (${fl.c} px sichtbar, ${fl.s} px breit)`);
    await bild(h, hz, 'p221-zeigen-handy-dunkel.png');
    await bild(h, hu, 'p221-ueben-handy-dunkel.png');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    const dz = d.locator('section.er-baustein[data-er-modus="zeigen"][data-bereit]');
    await dz.waitFor();
    await bild(d, dz, 'p221-zeigen-dunkel.png');
    await dz.locator('[data-er-ansicht="sql"]').click();
    await bild(d, dz, 'p221-sql-dunkel.png');

    console.log('4 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p221-zeigen"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    pruef((await palette(admin)).includes('er'), 'Palette: ER-Diagramm');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p221-zeigen"] section.er-baustein svg').count()) === 1, 'Vorschau zeichnet das Diagramm');
    await admin.locator('.bkx-blatt [data-puck-component="p221-zeigen"]').click();
    pruef(await warte(async () => (await admin.locator('[data-feld="er-attribute"]').count()) > 0 || (await admin.getByText('Entitäten (höchstens').count()) > 0, 10000), 'Felder: Entitäten');
    await bild(admin, admin.locator('body'), 'p221-baukasten.png');

    console.log('5 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + SEITE);
    pruef((await s.locator('section.er-baustein').count()) === 0, 'aus: kein ER-Baustein');
    const ers = await s.locator('.fb-ersatz[data-ersatz="er"]').first().innerText();
    pruef(ers.includes('P221 Schule zeigen') && ers.includes('Klasse (1) – besucht – (n) Schueler') && ers.includes('CREATE TABLE'), 'aus: Entitäten, Beziehungen und CREATE TABLE als Text');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p221-zeigen"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    pruef(!(await palette(admin)).includes('er'), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    const v = VORHER || 'tester';
    sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', '${v}') on conflict (schluessel) do update set stufe = '${v}'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

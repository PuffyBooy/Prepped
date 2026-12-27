// p181 · Chemie-Bausteine (Schalter „molekuel“ und „reaktionsgleichung“) – lib/chemie/*, components/bloecke/Molekuel.tsx,
//   components/bloecke/Reaktionsgleichung.tsx, Bausteine in lib/bloecke.ts, Baukasten-Felder lib/baukasten/chemie-felder.tsx
// 1 Lernseite (Blöcke per SQL in stoff_seite wie p160): Ethanol mit Summenformel, Strukturformel und 3D-Modell;
//   drehen per Tastatur (Pfeile, +, 0), per Knopf; Frage „Finde die Hydroxy-Gruppe“: C antippen = falsch, O = richtig
// 2 Glycin: Gruppen-Knöpfe Amino + Carboxy, Erklärung; Atom der Carboxy-Gruppe antippen; Skelett/Valenzstrich umschalten
// 3 Reaktionsgleichung Fe2O3 + C: Tabelle rot, Tipp zeigt Fe, verdoppelte Lösung = „kürzen“, dann + / − bis grün
//   (Abhak-Moment); Ionen-Gleichung mit Ladungszeile und Zuständen; Screenshots hell
// 4 Handy (390 px) und dunkel: kein waagrechtes Scrollen, Knöpfe groß genug; Screenshots
// 5 Baukasten (Admin): Palette „Chemie“, Felder Atome/Bindungen/Summenformel mit Prüfung, Vorlage füllt Atome,
//   Gleichung zeigt Lösung bzw. „kommt nur links vor“
// 6 Schalter aus: Text-Ersatz (Name + Summenformel, Gleichung mit Lösung), nicht in der Palette
// Am Ende: Bausteine weg, Schalter wie vorher (sonst Zeile mit tester).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P181_BILDER || path.join(__dirname, 'shots');
const ALEX = '/mnt/project-files/interaktiv-ausbau/chemie/';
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

const SCHALTER = ['molekuel', 'reaktionsgleichung'];
const VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
fs.mkdirSync(SHOTS, { recursive: true });
let alexOk = true;
try { fs.mkdirSync(ALEX, { recursive: true }); } catch { alexOk = false; }

const mol = (id, vorlage, extra) => ({ id, typ: 'molekuel', titel: '', text: '', vorlage, name: '', formel: '', atome: [], bindungen: [], wasserstoff: true, ansicht: 'beide', strich: 'valenz', gruppen: false, finde: '', ...extra });
const P181_BLOECKE = JSON.stringify([
  mol('p181-ethanol', 'ethanol', { name: 'Ethanol', formel: 'C2H5OH', text: 'P181 Dreh das Modell und finde die Gruppe.', finde: 'hydroxy' }),
  mol('p181-glycin', 'glycin', { name: 'Glycin', formel: 'C2H5NO2', gruppen: true }),
  { id: 'p181-eisen', typ: 'reaktionsgleichung', titel: 'P181 Hochofen', text: 'Gleiche aus.', links: ['Fe2O3', 'C'], rechts: ['Fe', 'CO2'], zustaende: false },
  { id: 'p181-ionen', typ: 'reaktionsgleichung', titel: 'P181 Silber', text: '', links: ['Cu(s)', 'Ag+(aq)'], rechts: ['Cu2+(aq)', 'Ag(s)'], zustaende: true },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p181%'), '[]'::jsonb) where ${SEITE_SQL}`);

/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, K, wert) {
  // networkidle: erst wählen, wenn das Skript der Seite da ist, sonst wird nichts gespeichert
  await admin.goto(B + '/admin/tester', { waitUntil: 'networkidle' });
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
/** ein Element ganz ins Bild (Fenster kurz höher) – und für Alex kopieren */
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2600 });
  await p.waitForTimeout(400);
  await el.screenshot({ path: path.join(SHOTS, `p181-${name}`) });
  await p.setViewportSize(vp);
  if (alexOk) try { fs.copyFileSync(path.join(SHOTS, `p181-${name}`), ALEX + name); } catch { alexOk = false; }
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);
const dunkel = (p) => p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P181_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    for (const k of SCHALTER) await stufe(admin, k, 'alle');

    console.log('1 Molekül: Ethanol, drehen, Finde die Hydroxy-Gruppe');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + SEITE);
    const eth = s.locator('section.mol-baustein[data-mol="ethanol"]');
    await eth.waitFor({ timeout: 15000 });
    await eth.scrollIntoViewIfNeeded();
    pruef((await eth.locator('h3').innerText()) === 'Ethanol', 'Name Ethanol');
    pruef((await eth.locator('[data-summenformel]').innerText()) === 'C₂H₅OH', `Summenformel ${await eth.locator('[data-summenformel]').innerText()}`);
    pruef((await eth.innerText()).includes('P181 Dreh das Modell'), 'Arbeitsauftrag steht da');
    pruef((await eth.locator('svg.mol-struktur').count()) === 1 && (await eth.locator('svg.mol-3d').count()) === 1, 'Strukturformel und 3D-Modell');
    pruef((await eth.locator('svg.mol-struktur text.mol-el').count()) === 9, `Valenzstrich: alle 9 Atome beschriftet (${await eth.locator('svg.mol-struktur text.mol-el').count()})`);
    pruef((await eth.locator('svg.mol-struktur .mol-paar line').count()) === 2, 'zwei freie Elektronenpaare am O als Striche');
    pruef((await eth.locator('svg.mol-3d .mol-kugel').count()) === 9 && (await eth.locator('svg.mol-3d .mol-stab').count()) === 8, '3D: 9 Kugeln, 8 Stäbe');
    const flaeche = eth.locator('.mol-modell-flaeche');
    pruef(((await flaeche.getAttribute('aria-label')) || '').includes('Pfeiltasten'), 'Modell mit aria-label (Pfeiltasten)');
    const d0 = await flaeche.getAttribute('data-drehung');
    await flaeche.focus();
    for (let i = 0; i < 3; i++) await flaeche.press('ArrowRight');
    const d1 = await flaeche.getAttribute('data-drehung');
    pruef(d1 !== d0, `Tastatur: Pfeil rechts dreht (${d0} → ${d1})`);
    await flaeche.press('ArrowUp');
    pruef((await flaeche.getAttribute('data-drehung')) !== d1, 'Tastatur: Pfeil hoch kippt');
    await flaeche.press('+');
    pruef((await flaeche.getAttribute('data-zoom')) === '1.15', '+ zoomt');
    await flaeche.press('0');
    pruef((await flaeche.getAttribute('data-drehung')) === d0 && (await flaeche.getAttribute('data-zoom')) === '1.00', '0 setzt zurück');
    await eth.getByRole('button', { name: 'Nach links drehen' }).click();
    pruef((await flaeche.getAttribute('data-drehung')) !== d0, 'Knopf ← dreht');
    // Ziehen mit der Maus
    const box = await eth.locator('svg.mol-3d').boundingBox();
    const dz = await flaeche.getAttribute('data-drehung');
    await s.mouse.move(box.x + 40, box.y + box.height / 2);
    await s.mouse.down();
    await s.mouse.move(box.x + 140, box.y + box.height / 2 + 20, { steps: 6 });
    await s.mouse.up();
    pruef((await flaeche.getAttribute('data-drehung')) !== dz, 'Ziehen mit der Maus dreht');

    pruef((await eth.locator('[data-test="mol-frage"]').innerText()).includes('Finde die Hydroxy-Gruppe'), 'Frage: Finde die Hydroxy-Gruppe');
    pruef((await eth.locator('.mol-gruppe-fl').count()) === 0, 'Frage offen: Gruppe noch nicht markiert');
    const cZiel = eth.locator(`svg.mol-struktur circle.mol-ziel[aria-label*="(C)"]`).first();
    await cZiel.click();
    pruef(await warte(async () => (await eth.locator('.mol-meldung[data-ergebnis="falsch"]').count()) === 1, 3000), 'C antippen: falsch');
    pruef((await eth.locator('.mol-meldung').innerText()).includes('keiner funktionellen Gruppe'), `Hinweis: ${await eth.locator('.mol-meldung').innerText()}`);
    pruef((await eth.getByRole('button', { name: 'Lösung zeigen' }).count()) === 1, 'nach falscher Antwort: „Lösung zeigen“');
    const oZiel = eth.locator(`svg.mol-struktur circle.mol-ziel[aria-label*="(O)"]`);
    await oZiel.focus();
    await oZiel.press('Enter');
    pruef(await warte(async () => (await eth.getAttribute('data-geloest')) === '', 3000), 'O per Tastatur (Enter): gelöst');
    pruef((await eth.locator('.mol-meldung[data-ergebnis="richtig"]').innerText()).includes('Hydroxy-Gruppe'), 'Meldung: Richtig – Hydroxy-Gruppe');
    pruef((await eth.locator('[data-erklaerung="hydroxy"]').innerText()).includes('Alkohol'), 'Erklärung der Hydroxy-Gruppe');
    pruef((await eth.locator('.mol-gruppe-fl[data-gruppe="hydroxy"]').count()) === 1 && (await eth.locator('svg.mol-3d .mol-kugel.an').count()) === 2, 'Gruppe markiert (2D-Fläche, 3D: O und H mit Ring)');
    await s.waitForTimeout(1900); // Feier ist vorbei
    await bild(s, eth, '01-molekuel-ethanol-gefunden-hell.png');

    console.log('2 Glycin: Gruppen antippen, Skelett');
    const gly = s.locator('section.mol-baustein[data-mol="glycin"]');
    await gly.scrollIntoViewIfNeeded();
    const knoepfe = await gly.locator('.mol-gruppe-knopf').evaluateAll((l) => l.map((e) => e.getAttribute('data-gruppe')).sort());
    pruef(JSON.stringify(knoepfe) === '["amino","carboxy"]', `Gruppen-Knöpfe: ${knoepfe}`);
    await gly.locator('.mol-gruppe-knopf[data-gruppe="amino"]').click();
    pruef((await gly.locator('[data-erklaerung="amino"]').innerText()).includes('basisch'), 'Amino-Gruppe: Erklärung (basisch)');
    pruef((await gly.locator('.mol-gruppe-knopf[data-gruppe="amino"]').getAttribute('aria-pressed')) === 'true', 'Knopf gedrückt (aria-pressed)');
    await gly.locator('svg.mol-struktur circle.mol-ziel[aria-label*="(O)"]').first().click();
    pruef(await warte(async () => (await gly.locator('[data-erklaerung="carboxy"]').count()) === 1, 3000), 'O der Carboxy-Gruppe angetippt: Erklärung Carboxy');
    pruef((await gly.locator('[data-erklaerung="carboxy"]').innerText()).includes('sauer'), 'Carboxy: „sauer“');
    await gly.locator('button[data-strich="skelett"]').click();
    pruef((await gly.locator('svg.mol-struktur').getAttribute('data-strich')) === 'skelett', 'umgeschaltet auf Skelett');
    const labels = await gly.locator('svg.mol-struktur text.mol-el').allTextContents();
    pruef(labels.some((t) => t.replace(/\s/g, '') === 'OH' || t.replace(/\s/g, '') === 'HO') && labels.some((t) => /N/.test(t) && /H/.test(t)), `Skelett: OH und NH₂ als Beschriftung (${labels.join(' | ')})`);
    pruef(!labels.some((t) => t.trim() === 'C'), 'Skelett: keine C-Beschriftung');
    await bild(s, gly, '02-molekuel-glycin-skelett-hell.png');

    console.log('3 Reaktionsgleichung');
    const rg = s.locator('section.rg-baustein').filter({ hasText: 'P181 Hochofen' });
    await rg.scrollIntoViewIfNeeded();
    const zeile = (el) => rg.locator(`tr[data-element="${el}"]`);
    pruef((await rg.locator('.rg-stoff').count()) === 4, '4 Stoffe');
    pruef((await rg.locator('.rg-formel').first().getAttribute('aria-label')) === 'Fe₂O₃', 'Formel Fe₂O₃ (aria-label)');
    pruef((await rg.locator('.rg-formel sub').first().innerText()) === '2', 'tiefgestellte Zahl');
    pruef((await zeile('Fe').getAttribute('class')) === 'nein' && (await zeile('C').getAttribute('class')) === 'ok', 'Start: Fe rot, C grün');
    pruef((await zeile('O').innerText()).replace(/\s+/g, ' ').includes('O 3 2'), 'O: links 3, rechts 2');
    await rg.locator('[data-knopf="tipp"]').click();
    pruef((await zeile('Fe').getAttribute('data-tipp')) === '' && (await rg.locator('.rg-tipp').innerText()).includes('Fe'), `Tipp zeigt Fe: ${await rg.locator('.rg-tipp').innerText()}`);
    const koef = (i) => rg.locator(`input[data-koeffizient="${i}"]`);
    for (const [i, w] of [[0, 4], [1, 6], [2, 8], [3, 6]]) await koef(i).fill(String(w));
    pruef(await warte(async () => (await rg.locator('.rg-status').getAttribute('data-status')) === 'kuerzen', 3000), '4, 6, 8, 6: stimmt, aber kürzen');
    pruef((await rg.locator('.rg-kuerzen').innerText()).includes('durch 2'), 'Hinweis: alle durch 2 teilen');
    await rg.locator('[data-knopf="zuruecksetzen"]').click();
    pruef((await koef(0).inputValue()) === '1', 'Zurücksetzen: wieder 1');
    const plus = (i) => rg.locator(`[data-stoff="${i}"] .rg-knopf`).nth(1);
    await plus(0).click();
    for (let i = 0; i < 2; i++) await plus(1).click();
    for (let i = 0; i < 3; i++) await plus(2).click();
    pruef((await rg.getAttribute('data-fertig')) === null, '2, 3, 4, 1: noch nicht fertig');
    for (let i = 0; i < 3; i++) await plus(3).click();
    await rg.locator(`[data-stoff="3"] .rg-knopf`).first().click(); // − : 4 → 3
    pruef(await warte(async () => (await rg.getAttribute('data-fertig')) === '', 3000), '2 Fe₂O₃ + 3 C → 4 Fe + 3 CO₂: grün');
    pruef((await rg.locator('.rg-fertig').innerText()).includes('Ausgeglichen'), 'Meldung „Ausgeglichen!“ mit Haken');
    pruef((await rg.locator('tr.nein').count()) === 0, 'alle Zeilen grün');
    await bild(s, rg, '03-reaktion-ausgeglichen-hell.png');
    const ion = s.locator('section.rg-baustein').filter({ hasText: 'P181 Silber' });
    await ion.scrollIntoViewIfNeeded();
    pruef((await ion.locator('tr[data-element="ladung"]').count()) === 1, 'Ionen: Zeile Ladung');
    pruef((await ion.locator('tr[data-element="ladung"]').innerText()).replace(/\s+/g, ' ').includes('1+ 2+'), `Ladung links 1+, rechts 2+ (${(await ion.locator('tr[data-element="ladung"]').innerText()).replace(/\s+/g, ' ')})`);
    pruef((await ion.locator('.rg-zustand').count()) === 4 && (await ion.locator('.rg-zustand').first().innerText()) === '(s)', 'Zustände (s), (aq) stehen da');
    await ion.locator('[data-knopf="tipp"]').click();
    await ion.locator('[data-knopf="loesung"]').click();
    pruef((await ion.locator('.rg-loesung').innerText()).includes('Cu (s) + 2 Ag⁺ (aq) → Cu²⁺ (aq) + 2 Ag (s)'), `Lösung zeigen: ${await ion.locator('.rg-loesung').innerText()}`);
    await bild(s, ion, '04-reaktion-ionen-loesung-hell.png');

    console.log('4 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    seiten.push(h);
    await h.goto(B + SEITE);
    await dunkel(h);
    const he = h.locator('section.mol-baustein[data-mol="ethanol"]');
    await he.waitFor({ timeout: 15000 });
    await he.scrollIntoViewIfNeeded();
    await h.waitForTimeout(800);
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 391, `Handy: kein waagrechtes Scrollen (${breit} px)`);
    const dk = await he.locator('.mol-dreh-knoepfe .knopf').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height));
    pruef(dk.every((x) => x >= 34), `Handy: Dreh-Knöpfe groß genug (${dk.map(Math.round).join(', ')} px)`);
    const farben = await he.locator('svg.mol-struktur text.mol-el-C').first().evaluate((e) => getComputedStyle(e).fill);
    pruef(farben !== 'rgb(17, 17, 17)', `dunkel: C-Beschriftung hell (${farben})`);
    await bild(h, he, '05-molekuel-ethanol-handy-dunkel.png');
    const hr = h.locator('section.rg-baustein').filter({ hasText: 'P181 Hochofen' });
    await hr.scrollIntoViewIfNeeded();
    const rk = await hr.locator('.rg-knopf').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height));
    pruef(rk.every((x) => x >= 32), `Handy: +/− groß genug (${rk.map(Math.round).join(', ')} px)`);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: Gleichung bricht um, kein waagrechtes Scrollen');
    await bild(h, hr, '06-reaktion-handy-dunkel.png');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    await dunkel(d);
    const dg = d.locator('section.mol-baustein[data-mol="glycin"]');
    await dg.waitFor({ timeout: 15000 });
    await dg.locator('.mol-gruppe-knopf[data-gruppe="carboxy"]').click();
    await bild(d, dg, '07-molekuel-glycin-carboxy-dunkel.png');
    const dr = d.locator('section.rg-baustein').filter({ hasText: 'P181 Hochofen' });
    await dr.locator('[data-knopf="tipp"]').click();
    await bild(d, dr, '08-reaktion-tipp-dunkel.png');

    console.log('5 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p181-ethanol"]', { timeout: 60000 });
    await admin.waitForTimeout(800);
    const pal = await palette(admin);
    pruef(pal.includes('molekuel') && pal.includes('reaktionsgleichung'), 'Palette: Molekül und Reaktionsgleichung');
    pruef((await admin.locator('.bkx-palette').innerText()).toLowerCase().includes('chemie'), 'Palette: Gruppe „Chemie“');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p181-ethanol"] svg.mol-3d').count()) === 1, 'Vorschau zeichnet das 3D-Modell');
    await admin.locator('.bkx-blatt [data-puck-component="p181-glycin"] .mol-kopf').click();
    await admin.waitForTimeout(800);
    pruef((await admin.locator('[data-feld="mol-atome"] textarea').count()) === 1 && (await admin.locator('[data-feld="mol-bindungen"] textarea').count()) === 1, 'Felder Atome und Bindungen');
    pruef((await admin.locator('[data-feld="mol-pruefung"]').innerText()).includes('passt'), `Summenformel geprüft: ${await admin.locator('[data-feld="mol-pruefung"]').innerText()}`);
    // Puck schreibt die Werte der Auswahl als JSON in die <option>
    const vorlageSel = admin.locator('select').filter({ has: admin.locator(`option[value='{"value":"wasser"}']`) }).first();
    await vorlageSel.selectOption('{"value":"wasser"}');
    pruef(await warte(async () => (await admin.locator('[data-feld="mol-atome"] textarea').inputValue()) === 'O', 5000), `Vorlage Wasser füllt Atome („${await admin.locator('[data-feld="mol-atome"] textarea').inputValue()}“)`);
    pruef(await warte(async () => (await admin.locator('[data-feld="mol-pruefung"]').innerText()).includes('passt'), 4000), `Wasser: Summenformel passt`);
    await admin.locator('[data-feld="mol-formel"] input').fill('H2O2');
    pruef(await warte(async () => (await admin.locator('[data-feld="mol-pruefung"]').innerText()).includes('Die Atome ergeben H₂O'), 4000), `falsche Formel erkannt: ${await admin.locator('[data-feld="mol-pruefung"]').innerText()}`);
    await admin.locator('[data-feld="mol-bindungen"] textarea').fill('1-9');
    pruef(await warte(async () => (await admin.locator('[data-feld="mol-pruefung"]').innerText()).includes('gibt es nicht'), 4000), 'Bindung zu Atom 9: Fehler');
    await admin.screenshot({ path: path.join(SHOTS, 'p181-baukasten-molekuel.png') });
    if (alexOk) try { fs.copyFileSync(path.join(SHOTS, 'p181-baukasten-molekuel.png'), ALEX + '09-baukasten-molekuel-hell.png'); } catch { /* egal */ }
    await admin.locator('.bkx-blatt [data-puck-component="p181-eisen"] .mol-kopf').click();
    await admin.waitForTimeout(800);
    pruef((await admin.locator('[data-feld="rg-pruefung"]').innerText()).includes('2 Fe₂O₃ + 3 C → 4 Fe + 3 CO₂'), `Gleichung: Lösung angezeigt (${await admin.locator('[data-feld="rg-pruefung"]').innerText()})`);
    await admin.locator('[data-feld="rg-rechts"] input').first().fill('Cu');
    pruef(await warte(async () => (await admin.locator('[data-feld="rg-pruefung"]').innerText()).includes('kommt nur'), 4000), `unlösbar erkannt: ${await admin.locator('[data-feld="rg-pruefung"]').innerText()}`);
    await admin.locator('[data-feld="rg-rechts"] input').first().fill('Fe');
    await admin.screenshot({ path: path.join(SHOTS, 'p181-baukasten-reaktion.png') });
    if (alexOk) try { fs.copyFileSync(path.join(SHOTS, 'p181-baukasten-reaktion.png'), ALEX + '10-baukasten-reaktion-hell.png'); } catch { /* egal */ }

    console.log('6 Schalter aus');
    for (const k of SCHALTER) await stufe(admin, k, 'aus');
    // Baukasten-Änderungen (Autospeichern) zurück: frische Bausteine
    bloeckeWeg();
    sql(`update stoff_seite set bloecke = bloecke || '${P181_BLOECKE}'::jsonb where ${SEITE_SQL}`);
    await s.goto(B + SEITE);
    await s.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await s.locator('section.mol-baustein, section.rg-baustein').count()) === 0, 'aus: keine interaktiven Chemie-Bausteine');
    const me = s.locator('.fb-ersatz[data-ersatz="molekuel"]');
    const re = s.locator('.fb-ersatz[data-ersatz="reaktionsgleichung"]');
    pruef((await me.count()) === 2 && (await re.count()) === 2, 'aus: je zwei Text-Ersatz-Blöcke');
    const mt = await me.first().innerText();
    pruef(mt.includes('Molekül: Ethanol') && mt.includes('C₂H₅OH') && mt.includes('Hydroxy-Gruppe'), `aus: Name, Summenformel, Gruppe („${mt.replace(/\s+/g, ' ').slice(0, 120)}…“)`);
    const rt = await re.first().innerText();
    pruef(rt.includes('Fe₂O₃ + C → Fe + CO₂') && rt.includes('Ausgeglichen: 2 Fe₂O₃ + 3 C → 4 Fe + 3 CO₂'), `aus: Gleichung mit Lösung („${rt.replace(/\s+/g, ' ').slice(0, 120)}…“)`);
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p181-ethanol"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const pal2 = await palette(admin);
    pruef(!pal2.includes('molekuel') && !pal2.includes('reaktionsgleichung'), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    for (const k of SCHALTER) sql(`insert into funktion_schalter (schluessel, stufe) values ('${k}', '${VORHER[k] || 'tester'}') on conflict (schluessel) do update set stufe = excluded.stufe`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

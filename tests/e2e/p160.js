// p160 · Simulationen zum Ausprobieren (Schalter „simulationen“) – lib/simulationen.ts, components/bloecke/Simulation.tsx,
//   Galerie app/uebungen/simulationen, Baustein „simulation“ (lib/bloecke.ts), Baukasten-Felder (lib/baukasten/puck-config.tsx)
// 1 Übungen: Kachel „Simulationen“; Galerie mit 9 Modellen, Filter Wirtschaft (2), Zinseszins groß (Kennwerte), Screenshots
// 2 Wurf in der Galerie: Regler mit der Tastatur (α 45° → 30°) ändert Wurfweite und Kurve, Zahlenfeld (v₀ = 20 mit Komma),
//   „Kurve merken“ (blasse Kurve + „gemerkt“-Werte), Animation läuft von selbst und lässt sich stoppen; Screenshot
// 3 Lernseite (Blöcke per SQL in stoff_seite wie p137): Simulation mit Startwerten, Ablese-Frage leer/falsch/richtig,
//   reduzierte Bewegung: keine Animation von selbst
// 4 Handy (390 px) und dunkel: kein waagrechtes Scrollen, Regler groß genug; Screenshots
// 5 Baukasten (Admin): Palette mit „Simulation“, Felder Modell/Startwerte/Frage, Vorschau zeichnet den Graphen
// 6 Schalter aus: Lernseite zeigt den Text-Ersatz (Werte, Ergebnis, Frage), keine Kachel, keine Galerie, nicht in der Palette
// Am Ende: Bausteine weg, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P160_BILDER || path.join(__dirname, 'shots');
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

const K = 'simulationen';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
fs.mkdirSync(SHOTS, { recursive: true });

const P160_BLOECKE = JSON.stringify([
  {
    id: 'p160-wurf', typ: 'simulation', titel: 'P160 Wurf', modell: 'wurf', text: 'P160 Finde den Winkel mit der größten Wurfweite.', start: { alpha: 30 },
    frage: { frage: 'P160 Bei welchem Winkel fliegt der Ball am weitesten?', antwort: 45, toleranz: 1, einheit: '°' },
  },
  { id: 'p160-zins', typ: 'simulation', titel: 'P160 Sparen', modell: 'zinseszins', text: '', start: { rate: 200, n: 10 } },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p160%'), '[]'::jsonb) where ${SEITE_SQL}`);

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

const kennwert = (sim, i) => sim.locator(`dd[data-kennwert="${i}"]`).evaluate((e) => e.childNodes[0].textContent.trim());
const kurve = (sim) => sim.locator('svg.sim-graph path.sim-kurve:not([data-alt])').first().getAttribute('d');
const regler = (sim, name) => sim.locator(`[data-parameter="${name}"]`);
/** ein Element ganz ins Bild (Fenster kurz höher, damit Kopfzeile und Leiste unten nichts verdecken) */
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2600 });
  await p.waitForTimeout(400);
  await el.screenshot({ path: path.join(SHOTS, name) });
  await p.setViewportSize(vp);
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P160_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Übungen und Galerie');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + '/uebungen');
    const kachel = s.locator('[data-test="einstieg-simulationen"]');
    pruef((await kachel.count()) === 1 && (await kachel.innerText()).includes('Simulationen'), 'Übungen: Kachel „Simulationen“');
    await kachel.click();
    await s.waitForURL(/\/uebungen\/simulationen/);
    await s.locator('.sim-galerie').waitFor({ timeout: 10000 });
    pruef((await s.locator('.sim-karte').count()) === 9, `Galerie: 9 Modelle (${await s.locator('.sim-karte').count()})`);
    const namen = await s.locator('.sim-karte b').allInnerTexts();
    pruef(['Schiefer Wurf', 'Fadenpendel', 'Federpendel mit Dämpfung', 'Freier Fall mit Luftwiderstand', 'Schiefe Ebene mit Reibung', 'Zinseszins mit Sparrate', 'Kredit mit Annuität'].every((n) => namen.includes(n)), 'Galerie: Wurf, Pendel, Feder, Fall, Ebene, Zinseszins, Kredit …');
    await s.screenshot({ path: path.join(SHOTS, 'p160-galerie.png'), fullPage: true });
    await s.getByRole('link', { name: 'Wirtschaft', exact: true }).click();
    await s.waitForURL(/fach=wirtschaft/);
    pruef((await s.locator('.sim-karte').count()) === 2, 'Filter Wirtschaft: 2 Modelle');
    await s.locator('.sim-karte[data-modell="zinseszins"]').click();
    const zins = s.locator('section.sim-baustein[data-sim="zinseszins"]');
    await zins.waitFor({ timeout: 10000 });
    pruef((await kennwert(zins, 0)) === '34.491,56 €' && (await kennwert(zins, 2)) === '9.491,56 €', `Zinseszins: Endkapital ${await kennwert(zins, 0)}, Zinsen ${await kennwert(zins, 2)}`);
    await regler(zins, 'p').locator('input.eingabe').fill('5');
    await regler(zins, 'p').locator('input.eingabe').press('Enter');
    pruef(await warte(async () => (await kennwert(zins, 0)) !== '34.491,56 €', 3000), `Zinssatz 5 %: Endkapital ${await kennwert(zins, 0)}`);
    await zins.locator('[data-knopf="merken"]').click();
    await regler(zins, 'rate').locator('input.eingabe').fill('250');
    await regler(zins, 'rate').locator('input.eingabe').press('Enter');
    await s.waitForTimeout(300);
    await bild(s, zins, 'p160-zinseszins.png');
    pruef((await zins.locator('.sim-frage').count()) === 1, 'Galerie: Beispiel-Frage zum Modell');

    console.log('2 Wurf: Regler, Zahlenfeld, Kurve merken, Animation');
    await s.goto(B + '/uebungen/simulationen?modell=wurf');
    const wurf = s.locator('section.sim-baustein[data-sim="wurf"]');
    await wurf.waitFor({ timeout: 10000 });
    pruef((await kennwert(wurf, 0)) === '22,94 m' && (await kennwert(wurf, 1)) === '5,73 m', `Start: Wurfweite ${await kennwert(wurf, 0)}, Gipfel ${await kennwert(wurf, 1)}`);
    pruef(await warte(async () => (await wurf.locator('circle[data-animation]').count()) === 1, 4000), 'Animation läuft von selbst (Punkt auf der Bahn)');
    const animKnopf = wurf.locator('[data-knopf="animation"]');
    pruef((await animKnopf.count()) === 1, 'Knopf für die Animation');
    const d0 = await kurve(wurf);
    const alpha = regler(wurf, 'alpha').locator('input[type=range]');
    pruef((await regler(wurf, 'alpha').locator('label').innerText()).includes('Abwurfwinkel') && (await alpha.getAttribute('aria-valuetext')) === '45 °', 'Regler mit Label und aria-valuetext');
    await alpha.focus();
    for (let i = 0; i < 15; i++) await alpha.press('ArrowLeft');
    pruef((await regler(wurf, 'alpha').locator('input.eingabe').inputValue()) === '30', 'Tastatur: α = 30');
    pruef((await kennwert(wurf, 0)) === '19,86 m', `Wurfweite bei 30°: ${await kennwert(wurf, 0)}`);
    pruef((await kurve(wurf)) !== d0, 'die Kurve hat sich geändert');
    await wurf.locator('[data-knopf="merken"]').click();
    pruef((await wurf.locator('path.sim-kurve[data-alt]').count()) === 1, '„Kurve merken“: blasse Kurve im Graphen');
    const v0 = regler(wurf, 'v0').locator('input.eingabe');
    await v0.fill('20,0');
    await v0.press('Enter');
    pruef(await warte(async () => (await kennwert(wurf, 0)) === '35,31 m', 3000), `v₀ = 20,0 (Komma): Wurfweite ${await kennwert(wurf, 0)}`);
    pruef((await wurf.locator('[data-vorher="0"]').innerText()).includes('19,86 m'), 'gemerkter Wert steht daneben (19,86 m)');
    await v0.fill('abc');
    await v0.press('Enter');
    pruef((await v0.getAttribute('aria-invalid')) === 'true', 'keine Zahl: Feld rot markiert');
    await v0.press('Escape');
    await animKnopf.click(); // Start (oder Stopp, falls sie noch läuft)
    if ((await animKnopf.getAttribute('aria-pressed')) === 'true') {
      await animKnopf.click();
      pruef((await animKnopf.getAttribute('aria-pressed')) === 'false', 'Stopp hält die Animation an');
    } else {
      await animKnopf.click();
      pruef((await animKnopf.getAttribute('aria-pressed')) === 'true', 'Start spielt die Animation');
    }
    await s.waitForTimeout(400);
    await bild(s, wurf, 'p160-wurf-gemerkt.png');

    console.log('3 Lernseite: Baustein mit Frage, reduzierte Bewegung');
    await s.goto(B + SEITE);
    const lw = s.locator('section.sim-baustein[data-sim="wurf"]');
    await lw.waitFor({ timeout: 15000 });
    pruef((await lw.innerText()).includes('P160 Finde den Winkel'), 'Arbeitsauftrag steht da');
    pruef((await regler(lw, 'alpha').locator('input.eingabe').inputValue()) === '30' && (await kennwert(lw, 0)) === '19,86 m', 'Startwerte aus dem Baustein (α = 30°)');
    const lz = s.locator('section.sim-baustein[data-sim="zinseszins"]');
    pruef((await regler(lz, 'rate').locator('input.eingabe').inputValue()) === '200' && (await kennwert(lz, 1)) === '25.000,00 €', `Sparen: 200 €/Monat, 10 Jahre → eingezahlt ${await kennwert(lz, 1)}`);
    const fr = lw.locator('.sim-frage');
    await fr.scrollIntoViewIfNeeded();
    await fr.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await fr.locator('.meldung.fehler').innerText()).includes('Schreib zuerst'), 'leer: Hinweis');
    await fr.locator('input').fill('40');
    await fr.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await fr.getAttribute('data-ergebnis')) === 'falsch', '40: falsch');
    await fr.getByRole('button', { name: 'Lösung zeigen' }).click();
    pruef((await fr.innerText()).includes('Lösung: 45° (± 1)'), 'Lösung zeigen: 45° (± 1)');
    await fr.getByRole('button', { name: 'Nochmal' }).click();
    await fr.locator('input').fill('45 °');
    await fr.locator('input').press('Enter');
    pruef((await fr.getAttribute('data-ergebnis')) === 'richtig', '„45 °“: richtig');
    const r = await login(b, 'schueler.a', 'schueler.apass1', { reducedMotion: 'reduce' });
    seiten.push(r);
    await r.goto(B + SEITE);
    const rw = r.locator('section.sim-baustein[data-sim="wurf"]');
    await rw.waitFor({ timeout: 15000 });
    await rw.scrollIntoViewIfNeeded();
    await r.waitForTimeout(1500);
    pruef((await rw.locator('circle[data-animation]').count()) === 0, 'reduzierte Bewegung: keine Animation von selbst');
    await rw.locator('[data-knopf="animation"]').click();
    pruef(await warte(async () => (await rw.locator('circle[data-animation]').count()) === 1, 3000), 'reduzierte Bewegung: Start-Knopf spielt sie trotzdem');

    console.log('4 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    seiten.push(h);
    await h.goto(B + '/uebungen/simulationen?modell=pendel');
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const hp = h.locator('section.sim-baustein[data-sim="pendel"]');
    await hp.waitFor({ timeout: 10000 });
    await h.waitForTimeout(1500);
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 391, `Handy: kein waagrechtes Scrollen (${breit} px)`);
    pruef((await hp.locator('svg.sim-szene').count()) === 1, 'Pendel: Bild der Animation');
    const vb = await hp.locator('svg.sim-graph').getAttribute('viewBox');
    pruef(Number(vb.split(' ')[2]) <= 391, `Handy: Graph in echter Breite gezeichnet (Schrift lesbar, viewBox ${vb})`);
    const hoehen = await hp.locator('input[type=range]').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height));
    pruef(hoehen.every((x) => x >= 28), `Handy: Regler hoch genug (${hoehen.map(Math.round).join(', ')} px)`);
    const knoepfe = await hp.locator('.sim-knoepfe .knopf').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height));
    pruef(knoepfe.every((x) => x >= 34), `Handy: Knöpfe groß genug (${knoepfe.map(Math.round).join(', ')} px)`);
    const farben = await hp.locator('.sim-ergebnis').evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    pruef(farben[0] !== farben[1], `dunkel: Text ${farben[0]} auf ${farben[1]}`);
    await bild(h, hp, 'p160-handy-dunkel.png');
    await h.goto(B + SEITE);
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const hw = h.locator('section.sim-baustein[data-sim="wurf"]');
    await hw.waitFor({ timeout: 15000 });
    await hw.scrollIntoViewIfNeeded();
    await h.waitForTimeout(800);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy-Lernseite: kein waagrechtes Scrollen');
    await bild(h, hw, 'p160-lernseite-handy-dunkel.png');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + '/uebungen/simulationen?modell=feder');
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await d.locator('section.sim-baustein[data-sim="feder"]').waitFor({ timeout: 10000 });
    await d.waitForTimeout(2500);
    await bild(d, d.locator('section.sim-baustein[data-sim="feder"]'), 'p160-feder-dunkel.png');

    console.log('5 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p160-wurf"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const pal = await palette(admin);
    pruef(pal.includes('simulation'), 'Palette: Simulation');
    pruef((await admin.locator('.bkx-palette').innerText()).includes('Simulation zum Ausprobieren'), 'Palette: Name „Simulation zum Ausprobieren“');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p160-wurf"] svg.sim-graph').count()) === 1, 'Vorschau im Baukasten zeichnet den Graphen');
    await admin.locator('.bkx-blatt [data-puck-component="p160-wurf"]').click();
    await admin.waitForTimeout(800);
    pruef((await admin.locator('[data-feld="sim-start"]').count()) === 1 && (await admin.locator('[data-feld="sim-frage"]').count()) === 1, 'Felder: Startwerte und Frage');
    const startText = await admin.locator('[data-feld="sim-start"]').innerText();
    pruef(startText.includes('Abwurfwinkel α') && startText.includes('Abwurfhöhe'), 'Startwerte passen zum Modell (Wurf)');
    const opt = await admin.locator('select option').evaluateAll((l) => l.map((o) => o.getAttribute('label') || o.textContent));
    pruef(opt.includes('Physik: Schiefer Wurf') && opt.includes('Wirtschaft: Kredit mit Annuität') && opt.includes('Mathematik: Exponentielles Wachstum und Zerfall'), 'Auswahl des Modells (alle Modelle)');
    await admin.screenshot({ path: path.join(SHOTS, 'p160-baukasten.png') });

    console.log('6 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + SEITE);
    await s.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await s.locator('section.sim-baustein').count()) === 0, 'aus: keine Simulation');
    const ersatz = s.locator('.fb-ersatz[data-ersatz="simulation"]');
    pruef((await ersatz.count()) === 2, 'aus: zwei Text-Ersatz-Blöcke');
    const et = await ersatz.first().innerText();
    pruef(et.includes('Simulation: P160 Wurf') && et.includes('α = 30°') && et.includes('Wurfweite = 19,86 m') && et.includes('Lösung: 45° (± 1)'), `aus: Text mit Werten, Ergebnis, Frage („${et.replace(/\s+/g, ' ').slice(0, 120)}…“)`);
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test="einstieg-simulationen"]').count()) === 0, 'aus: keine Kachel unter Üben');
    await s.goto(B + '/uebungen/simulationen');
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1 && (await s.locator('.sim-galerie').count()) === 0, 'aus: Galerie abgeschaltet');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p160-wurf"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    pruef(!(await palette(admin)).includes('simulation'), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`delete from funktion_schalter where schluessel = '${K}'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

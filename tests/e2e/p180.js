// p180 · Paket C Physik: Bausteine „bewegung“, „kraefte“, „welle“ (Schalter bewegung, kraefte, welle) – lib/physik.ts,
//   components/bloecke/Physik.tsx, lib/bloecke.ts (Schema, Text-Ersatz, KI), lib/baukasten/puck-config.tsx (Felder)
// 1 Baukasten (Admin): Gruppe „Physik“ mit allen drei Bausteinen, Felder passend zu Ansicht/Vorlage (Abschnitte,
//   Neigung nur bei der schiefen Ebene), Vorschau zeichnet; Screenshot
// 2 Lernseite (Blöcke per SQL in stoff_seite wie p160) – Bewegung: Auto fährt von selbst, Stopp, Schritt (t = 6 s →
//   s = 40 m, v = 10 m/s), Regler v₀ per Tastatur, Zeitzeiger im Diagramm ziehen, Ablese-Frage falsch/richtig;
//   „Diagramm deuten“: nur v-t-Diagramm, Auswahl-Frage
// 3 Kräfte: Start 50 N, Pfeil per Tastatur kürzer (F₂ → 0 N ⇒ 40 N), Pfeil mit der Maus ziehen, Zahlenfelder bis zum
//   Kräftegleichgewicht, Zerlegung zuschalten, Frage; schiefe Ebene: Normalkraft, Reibung, Hangabtrieb, fester Pfeil
//   ohne Griff
// 4 Welle: läuft von selbst, Stopp hält an, Überlagerung konstruktiv → Auslöschung (φ₂ per Tastatur), stehende Welle mit
//   Knoten, Frage; reduzierte Bewegung: nichts läuft von selbst, Knopf startet
// 5 Handy (390 px) und dunkel: kein waagrechtes Scrollen, Griffe/Knöpfe groß genug; Screenshots
// 6 Schalter aus: Text-Ersatz (Werte, Ergebnis, Frage mit Lösung), nicht in der Palette
// Am Ende: Bausteine weg, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P180_BILDER || path.join(__dirname, 'shots');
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

const SCHALTER = ['bewegung', 'kraefte', 'welle'];
const VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
fs.mkdirSync(SHOTS, { recursive: true });

const frage = (f) => ({ text: '', antwort: '', toleranz: 0, einheit: '', auswahl: [], richtig: 0, erklaerung: '', ...f });
const ABSCHNITTE = [
  { art: 'beschleunigt', dauer: 4, a: 2.5 },
  { art: 'gleichfoermig', dauer: 4, a: 0 },
  { art: 'bremsen', dauer: 4, a: 2.5 },
  { art: 'stillstand', dauer: 2, a: 0 },
];
const P180_BLOECKE = JSON.stringify([
  {
    id: 'p180-bew', typ: 'bewegung', titel: 'P180 Fahrt zur Ampel', text: 'P180 Beobachte die Diagramme.', ansicht: 'spielen', koerper: 'auto', graphen: 'sva', v0: 0, abschnitte: ABSCHNITTE, regler: true,
    frage: frage({ text: 'P180 Wie weit fährt das Auto insgesamt?', antwort: '80', toleranz: 2, einheit: 'm', erklaerung: 'Fläche unter dem v-t-Diagramm.' }),
  },
  {
    id: 'p180-deuten', typ: 'bewegung', titel: 'P180 Diagramm deuten', text: '', ansicht: 'deuten', koerper: 'auto', graphen: 'v', v0: 0, abschnitte: ABSCHNITTE, regler: false,
    frage: frage({ text: 'P180 In welchem Abschnitt bremst das Auto?', auswahl: ['im 1.', 'im 2.', 'im 3.'], richtig: 2 }),
  },
  {
    id: 'p180-kraft', typ: 'kraefte', titel: 'P180 Zwei Kräfte', text: '', vorlage: 'frei', masse: 0, winkel: 30, reibung: 0,
    pfeile: [{ name: 'F₁', betrag: 40, richtung: 0, fest: false }, { name: 'F₂', betrag: 30, richtung: 90, fest: false }], zerlegung: false,
    frage: frage({ text: 'P180 Wie groß ist die resultierende Kraft am Anfang?', antwort: '50', toleranz: 1, einheit: 'N' }),
  },
  {
    id: 'p180-ebene', typ: 'kraefte', titel: 'P180 Schiefe Ebene', text: '', vorlage: 'ebene', masse: 10, winkel: 30, reibung: 0.2,
    pfeile: [{ name: 'F_Z', betrag: 20, richtung: 150, fest: true }], zerlegung: true, frage: frage({}),
  },
  {
    id: 'p180-welle', typ: 'welle', titel: 'P180 Zwei Wellen', text: '', art: 'welle', A: 2, lambda: 2, f: 0.5, phase: 0, bereich: 6, zweite: true, A2: 2, phase2: 0, stehend: false,
    frage: frage({ text: 'P180 Bei welcher Phasenverschiebung löschen sich die Wellen aus?', antwort: '180', toleranz: 5, einheit: '°' }),
  },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p180%'), '[]'::jsonb) where ${SEITE_SQL}`);

/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, K, wert) {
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
async function alle(admin, wert) { for (const k of SCHALTER) await stufe(admin, k, wert); }

/** ein Element ganz ins Bild (Fenster kurz höher, damit Kopfzeile und Leiste unten nichts verdecken) */
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2600 });
  await p.waitForTimeout(400);
  await el.screenshot({ path: path.join(SHOTS, name) });
  await p.setViewportSize(vp);
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);
const wert = (sec, k) => sec.locator(`dd[data-wert="${k}"]`).innerText();
const regler = (sec, name) => sec.locator(`[data-parameter="${name}"]`);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P180_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await alle(admin, 'alle');

    console.log('1 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p180-bew"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const pal = await palette(admin);
    pruef(['bewegung', 'kraefte', 'welle'].every((t) => pal.includes(t)), `Palette: bewegung, kraefte, welle (${pal.filter((t) => ['bewegung', 'kraefte', 'welle'].includes(t)).join(', ')})`);
    const palText = await admin.locator('.bkx-palette').innerText();
    pruef(palText.toLowerCase().includes('physik') && palText.includes('Kräfte und Pfeile') && palText.includes('Schwingung und Welle'), 'Palette: Gruppe „Physik“ mit Namen');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p180-bew"] svg.sim-graph').count()) === 3, 'Vorschau: Bewegung mit drei Diagrammen');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p180-kraft"] svg.phy-kraefte-bild').count()) === 1, 'Vorschau: Kräfte gezeichnet');
    await admin.locator('.bkx-blatt [data-puck-component="p180-bew"]').click({ position: { x: 20, y: 10 } });
    await admin.waitForTimeout(800);
    const felderBew = await admin.locator('body').innerText();
    pruef(felderBew.includes('Abschnitte nacheinander') && felderBew.includes('Startgeschwindigkeit v₀') && felderBew.includes('Diagramm deuten'), 'Felder Bewegung: Ansicht, v₀, Abschnitte');
    await admin.screenshot({ path: path.join(SHOTS, '01-baukasten-bewegung-felder.png') });
    await admin.locator('.bkx-blatt [data-puck-component="p180-ebene"]').click({ position: { x: 20, y: 10 } });
    await admin.waitForTimeout(800);
    const felderEbene = await admin.locator('body').innerText();
    pruef(felderEbene.includes('Neigung der Ebene') && felderEbene.includes('Reibungszahl') && felderEbene.includes('Kraftpfeile'), 'Felder schiefe Ebene: Neigung, Reibung, Pfeile');
    await admin.locator('.bkx-blatt [data-puck-component="p180-kraft"]').click({ position: { x: 20, y: 10 } });
    await admin.waitForTimeout(800);
    pruef(!(await admin.locator('body').innerText()).includes('Neigung der Ebene'), 'Felder freier Körper: ohne Neigung');

    console.log('2 Lernseite: Bewegung');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + SEITE);
    const bew = s.locator('section[data-physik="bewegung"][data-ansicht="spielen"]');
    await bew.waitFor({ timeout: 15000 });
    await bew.scrollIntoViewIfNeeded();
    const strecke = () => bew.locator('[data-strecke]').getAttribute('data-strecke');
    pruef(await warte(async () => Number(await strecke()) > 0.5, 6000), `Auto fährt von selbst (s = ${await strecke()} m)`);
    const play = bew.locator('[data-knopf="abspielen"]');
    if ((await play.getAttribute('aria-pressed')) === 'true') await play.click();
    pruef((await play.getAttribute('aria-pressed')) === 'false', 'Stopp hält an');
    const halt = await strecke();
    await s.waitForTimeout(500);
    pruef((await strecke()) === halt, 'nach dem Stopp bleibt das Auto stehen');
    await bew.getByRole('button', { name: 'Auf 0 s' }).click();
    for (let i = 0; i < 12; i++) await bew.locator('[data-knopf="schritt"]').click();
    pruef((await wert(bew, 't')) === '6 s' && (await wert(bew, 's')) === '40 m' && (await wert(bew, 'v')).startsWith('10 m/s (36 km/h)'), `Schritt ×12: t = ${await wert(bew, 't')}, s = ${await wert(bew, 's')}, v = ${await wert(bew, 'v')}`);
    pruef((await bew.locator('svg[data-diagramm="s"] [data-zeiger]').count()) === 1 && (await bew.locator('svg[data-diagramm="a"]').count()) === 1, 'Zeitzeiger im s-t-Diagramm, a-t-Diagramm da');
    const v0 = regler(bew, 'v0').locator('input[type=range]');
    pruef((await regler(bew, 'v0').locator('label').innerText()).includes('Startgeschwindigkeit') && (await v0.getAttribute('aria-valuetext')) === '0 m/s', 'Regler v₀ mit Label und aria-valuetext');
    await v0.focus();
    for (let i = 0; i < 4; i++) await v0.press('ArrowRight');
    pruef(await warte(async () => (await wert(bew, 'weg')) === '104 m', 3000), `Tastatur: v₀ = 2 m/s → Gesamtweg ${await wert(bew, 'weg')}`);
    const sDia = bew.locator('svg[data-diagramm="s"]');
    const box = await sDia.boundingBox();
    await s.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
    await s.mouse.down();
    await s.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2, { steps: 5 });
    await s.mouse.up();
    const tGezogen = Number((await wert(bew, 't')).replace(' s', '').replace(',', '.'));
    pruef(tGezogen > 10, `Zeitzeiger im Diagramm gezogen: t = ${tGezogen} s`);
    await bild(s, bew, '02-bewegung-auto-diagramme-hell.png');
    const fr = bew.locator('.bild-frage');
    await fr.locator('input').fill('70');
    await fr.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await fr.getAttribute('data-ergebnis')) === 'falsch', 'Frage: 70 m ist falsch');
    await fr.getByRole('button', { name: 'Nochmal' }).click();
    await fr.locator('input').fill('80 m');
    await fr.locator('input').press('Enter');
    pruef((await fr.getAttribute('data-ergebnis')) === 'richtig', 'Frage: „80 m“ ist richtig');

    const deu = s.locator('section[data-physik="bewegung"][data-ansicht="deuten"]');
    pruef((await deu.locator('.phy-strecke').count()) === 0 && (await deu.locator('[data-feld="zeitzeiger"]').count()) === 0, 'Diagramm deuten: kein Auto, kein Zeitzeiger');
    pruef((await deu.locator('svg[data-diagramm]').count()) === 1 && (await deu.locator('svg[data-diagramm="v"] path[data-kurve="v"]').count()) === 1, 'Diagramm deuten: nur das fertige v-t-Diagramm');
    await deu.getByRole('radio', { name: /im 3\./ }).click();
    await deu.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await deu.locator('.bild-frage').getAttribute('data-ergebnis')) === 'richtig', 'Diagramm deuten: Auswahl „im 3.“ richtig');
    await bild(s, deu, '03-bewegung-diagramm-deuten-hell.png');

    console.log('3 Kräfte');
    const kr = s.locator('section[data-physik="kraefte"][data-vorlage="frei"]');
    await kr.scrollIntoViewIfNeeded();
    pruef((await kr.locator('[data-wert="res"]').innerText()) === '50 N · 37°', `Start: F_res ${await kr.locator('[data-wert="res"]').innerText()}`);
    const griff2 = kr.locator('[data-griff="1"]');
    pruef((await griff2.getAttribute('role')) === 'slider' && (await griff2.getAttribute('aria-valuetext')) === 'F₂: 30 N, Richtung 90°', 'Griff: Schieber mit aria-valuetext');
    await griff2.focus();
    for (let i = 0; i < 6; i++) await s.keyboard.press('Shift+ArrowDown');
    pruef((await kr.locator('[data-wert="res"]').innerText()) === '40 N · 0°', `Tastatur: F₂ → 0 N ⇒ F_res ${await kr.locator('[data-wert="res"]').innerText()}`);
    await s.keyboard.press('Shift+ArrowUp');
    await s.keyboard.press('ArrowLeft');
    pruef((await griff2.getAttribute('aria-valuetext')) === 'F₂: 5 N, Richtung 95°', `Tastatur: ↑ Betrag, ← dreht (${await griff2.getAttribute('aria-valuetext')})`);
    const g1 = await kr.locator('[data-griff="0"] .phy-griff-punkt').boundingBox();
    await s.mouse.move(g1.x + g1.width / 2, g1.y + g1.height / 2);
    await s.mouse.down();
    await s.mouse.move(g1.x - 60, g1.y - 80, { steps: 6 });
    await s.mouse.up();
    const t1 = await kr.locator('[data-griff="0"]').getAttribute('aria-valuetext');
    pruef(t1 !== 'F₁: 40 N, Richtung 0°', `Maus: F₁ gezogen (${t1})`);
    // Gleichgewicht über die Zahlenfelder: F₁ = 30 N nach rechts, F₂ = 30 N nach links
    const feld = (name, art) => kr.getByRole('textbox', { name: `${name}: ${art}` });
    await feld('F₁', 'Betrag').fill('30'); await feld('F₁', 'Betrag').press('Enter');
    await feld('F₁', 'Richtung').fill('0'); await feld('F₁', 'Richtung').press('Enter');
    await feld('F₂', 'Betrag').fill('30,0'); await feld('F₂', 'Betrag').press('Enter');
    await feld('F₂', 'Richtung').fill('180'); await feld('F₂', 'Richtung').press('Enter');
    pruef(await warte(async () => (await kr.getAttribute('data-gleichgewicht')) === '', 3000), 'Zahlenfelder: Kräftegleichgewicht erkannt');
    pruef((await kr.locator('[data-ergebnis="gleichgewicht"]').innerText()).includes('Kräftegleichgewicht'), 'Meldung „Kräftegleichgewicht“');
    await feld('F₂', 'Richtung').fill('120'); await feld('F₂', 'Richtung').press('Enter');
    await kr.locator('[data-feld="zerlegung"]').check();
    pruef((await kr.locator('.phy-komponenten').count()) >= 3 && (await kr.locator('[data-zerlegung="res"]').count()) === 1, 'Zerlegung: Komponenten x/y in Liste und Bild');
    await bild(s, kr, '04-kraefte-pfeile-zerlegung-hell.png');
    const kf = kr.locator('.bild-frage');
    await kf.locator('input').fill('50');
    await kf.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await kf.getAttribute('data-ergebnis')) === 'richtig', 'Kräfte-Frage: 50 N richtig');
    const eb = s.locator('section[data-physik="kraefte"][data-vorlage="ebene"]');
    await eb.scrollIntoViewIfNeeded();
    pruef((await eb.locator('[data-kraft="F_N"]').count()) === 1 && (await eb.locator('[data-kraft="F_R"]').count()) === 1 && (await eb.locator('[data-kraft="F_G"]').count()) === 1, 'Ebene: Gewicht, Normalkraft, Reibung');
    pruef((await eb.innerText()).includes('Hangabtrieb: 49,1 N'), 'Ebene: Hangabtrieb 49,1 N');
    pruef((await eb.locator('[data-griff]').count()) === 0 && (await eb.locator('[data-pfeil="F_Z"].phy-fest').count()) === 1, 'Ebene: fester Pfeil F_Z ohne Griff');
    pruef((await eb.locator('[data-zerlegung="gewicht"]').count()) === 1, 'Ebene: Gewicht zerlegt (gestrichelt)');
    await bild(s, eb, '05-kraefte-schiefe-ebene-hell.png');

    console.log('4 Welle');
    const we = s.locator('section[data-physik="welle"]');
    await we.scrollIntoViewIfNeeded();
    const zeit = () => we.locator('.sim-zeit').innerText();
    pruef(await warte(async () => (await zeit()) !== 't = 0,0 s', 5000), `Welle läuft von selbst (${await zeit()})`);
    const anim = we.locator('[data-knopf="animation"]');
    if ((await anim.getAttribute('aria-pressed')) === 'true') await anim.click();
    const z1 = await zeit();
    await s.waitForTimeout(500);
    pruef((await anim.getAttribute('aria-pressed')) === 'false' && (await zeit()) === z1, 'Stopp hält die Welle an');
    pruef((await we.locator('[data-ueberlagerung]').getAttribute('data-ueberlagerung')) === 'konstruktiv' && (await wert(we, 'amplitude')) === '4 cm', 'gleichphasig: konstruktiv, Amplitude 4 cm');
    pruef((await we.locator('path[data-kurve="summe"]').count()) === 1, 'Summe als eigene Kurve');
    const ph2 = regler(we, 'phase2').locator('input[type=range]');
    await ph2.focus();
    await ph2.press('End');
    pruef((await we.locator('[data-ueberlagerung]').getAttribute('data-ueberlagerung')) === 'ausloeschung' && (await wert(we, 'amplitude')) === '0 cm', 'φ₂ = 180° (Tastatur): Auslöschung');
    await bild(s, we, '06-welle-ausloeschung-hell.png');
    await we.locator('[data-feld="stehend"]').check();
    pruef((await we.locator('[data-ueberlagerung]').getAttribute('data-ueberlagerung')) === 'stehend' && (await we.locator('[data-knoten]').count()) >= 5, `stehende Welle mit Knoten (${await we.locator('[data-knoten]').count()})`);
    await anim.click();
    await s.waitForTimeout(700);
    await anim.click();
    await bild(s, we, '07-welle-stehend-hell.png');
    const wf = we.locator('.bild-frage');
    await wf.locator('input').fill('180');
    await wf.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await wf.getAttribute('data-ergebnis')) === 'richtig', 'Wellen-Frage: 180° richtig');

    const r = await login(b, 'schueler.a', 'schueler.apass1', { reducedMotion: 'reduce' });
    seiten.push(r);
    await r.goto(B + SEITE);
    const rb = r.locator('section[data-physik="bewegung"][data-ansicht="spielen"]');
    await rb.waitFor({ timeout: 15000 });
    await rb.scrollIntoViewIfNeeded();
    await r.waitForTimeout(1500);
    pruef((await rb.locator('[data-strecke]').getAttribute('data-strecke')) === '0.00', 'reduzierte Bewegung: Auto fährt nicht von selbst');
    const rw = r.locator('section[data-physik="welle"]');
    await rw.scrollIntoViewIfNeeded();
    await r.waitForTimeout(1200);
    pruef((await rw.locator('.sim-zeit').innerText()) === 't = 0,0 s', 'reduzierte Bewegung: Welle steht');
    await rw.locator('[data-knopf="animation"]').click();
    pruef(await warte(async () => (await rw.locator('.sim-zeit').innerText()) !== 't = 0,0 s', 3000), 'reduzierte Bewegung: Knopf startet die Welle');
    await rw.locator('[data-knopf="animation"]').click();

    console.log('5 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    seiten.push(h);
    await h.goto(B + SEITE);
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const hb = h.locator('section[data-physik="bewegung"][data-ansicht="spielen"]');
    await hb.waitFor({ timeout: 15000 });
    await hb.scrollIntoViewIfNeeded();
    await h.waitForTimeout(2500);
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 391, `Handy: kein waagrechtes Scrollen (${breit} px)`);
    const vb = await hb.locator('svg[data-diagramm="s"]').getAttribute('viewBox');
    pruef(Number(vb.split(' ')[2]) <= 391, `Handy: Diagramm in echter Breite (viewBox ${vb})`);
    const knoepfe = await hb.locator('.sim-knoepfe .knopf').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height));
    pruef(knoepfe.every((x) => x >= 34), `Handy: Knöpfe groß genug (${knoepfe.map(Math.round).join(', ')} px)`);
    const farben = await hb.locator('.sim-ergebnis').evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    pruef(farben[0] !== farben[1], `dunkel: Text ${farben[0]} auf ${farben[1]}`);
    await bild(h, hb, '08-bewegung-handy-dunkel.png');
    const hk = h.locator('section[data-physik="kraefte"][data-vorlage="frei"]');
    await hk.scrollIntoViewIfNeeded();
    const griffe = await hk.locator('.phy-griff-flaeche').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().width));
    pruef(griffe.every((x) => x >= 28), `Handy: Griffe groß genug zum Tippen (${griffe.map(Math.round).join(', ')} px)`);
    await bild(h, hk, '09-kraefte-handy-dunkel.png');
    const he = h.locator('section[data-physik="kraefte"][data-vorlage="ebene"]');
    await bild(h, he, '10-schiefe-ebene-handy-dunkel.png');
    const hw = h.locator('section[data-physik="welle"]');
    await hw.scrollIntoViewIfNeeded();
    await h.waitForTimeout(800);
    await bild(h, hw, '11-welle-handy-dunkel.png');
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: auch nach Kräften und Welle kein waagrechtes Scrollen');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const de = d.locator('section[data-physik="kraefte"][data-vorlage="ebene"]');
    await de.waitFor({ timeout: 15000 });
    await bild(d, de, '12-schiefe-ebene-dunkel.png');
    const dw = d.locator('section[data-physik="bewegung"][data-ansicht="spielen"]');
    await dw.scrollIntoViewIfNeeded();
    await d.waitForTimeout(3000);
    await bild(d, dw, '13-bewegung-dunkel.png');

    console.log('6 Schalter aus');
    await alle(admin, 'aus');
    await s.goto(B + SEITE);
    await s.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await s.locator('section[data-physik]').count()) === 0, 'aus: keine interaktiven Physik-Bausteine');
    const ersatz = s.locator('.fb-ersatz[data-ersatz="bewegung"], .fb-ersatz[data-ersatz="kraefte"], .fb-ersatz[data-ersatz="welle"]');
    pruef((await ersatz.count()) === 5, `aus: fünf Text-Ersatz-Blöcke (${await ersatz.count()})`);
    const et = await ersatz.first().innerText();
    pruef(et.includes('Bewegung: P180 Fahrt zur Ampel') && et.includes('Gesamtweg = 80 m') && et.includes('Lösung: 80 m (± 2)'), `aus: Bewegung als Text („${et.replace(/\s+/g, ' ').slice(0, 110)}…“)`);
    const kt = await s.locator('.fb-ersatz[data-ersatz="kraefte"]').first().innerText();
    pruef(kt.includes('resultierende Kraft = 50 N'), 'aus: Kräfte als Text mit Ergebnis');
    const wt = await s.locator('.fb-ersatz[data-ersatz="welle"]').innerText();
    pruef(wt.includes('c = λ·f = 1 m/s') && wt.includes('konstruktiv'), 'aus: Welle als Text mit Kennwerten');
    await bild(s, s.locator('.fb-ersatz[data-ersatz="bewegung"]').first(), '14-schalter-aus-text-ersatz.png');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p180-bew"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const palAus = await palette(admin);
    pruef(!['bewegung', 'kraefte', 'welle'].some((t) => palAus.includes(t)), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    for (const k of SCHALTER) {
      if (VORHER[k]) sql(`update funktion_schalter set stufe = '${VORHER[k]}' where schluessel = '${k}'`);
      else sql(`insert into funktion_schalter (schluessel, stufe) values ('${k}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    }
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

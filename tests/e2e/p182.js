// p182 · Paket D: Karte mit Orten (Schalter „karte“) und Begriffsnetz (Schalter „begriffsnetz“)
//   lib/karte.ts, lib/begriffsnetz.ts, components/bloecke/Karte.tsx, Begriffsnetz.tsx, app/api/karten/[datei]/route.ts,
//   Baukasten-Felder (lib/baukasten/puck-config.tsx, components/baukasten/NetzAnordnung.tsx)
// 1 Lernseite (Blöcke per SQL wie p160): Karte ohne Kartendatei = Umrisskarte (SVG, Länder + Bundesländer);
//   „Setz den Pin“: Fadenkreuz mit Pfeiltasten + Enter → Prüfen → Abstand in km; zweiter Ort per Klick genau → „Richtig!“,
//   richtiger Ort mit Linie; Auswertung am Ende
// 2 Karte „Erkunden“ mit Zeitregler (Marker nach Jahr), Marker per Tastatur → Erklärung; „Aufdecken“ nacheinander
// 3 Kartendatei-Route: HEAD basis.pmtiles ohne Datei = 404, kleine Test-Datei: Range → 206 + Content-Range, ohne Range
//   200, außerhalb → 416, ohne Login → 401; Worker von maplibre-gl kommt vom eigenen Server
// 4 Begriffsnetz „Lücken-Begriffe“: Antippen + Antippen, Tastatur (Leertaste/Enter), Ziehen mit der Maus; Prüfen mit
//   Rückmeldung je Lücke (falscher Ablenker rot, „richtig: …“), Nochmal, alles richtig; „Verbindung beschriften“
// 5 Handy (390 px) und dunkel: kein waagrechtes Scrollen, Netz hochkant; Screenshots hell/dunkel/Handy
// 6 Baukasten (Admin): Palette „Karte & Netz“, Felder (Orte, Anordnung zum Ziehen), Vorschau interaktiv
// 7 Schalter aus: Text-Ersatz (Orte als Liste, „A – Verbindung → B“), nicht in der Palette
// Am Ende: Bausteine und Test-Datei weg, Schalter wie vorher (bzw. tester).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P182_BILDER || path.join(__dirname, 'shots');
const KARTEN = process.env.KARTEN_ORDNER || path.join(process.env.UPLOAD_ORDNER || path.join(__dirname, '..', '..', 'uploads'), 'karten');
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

const KS = ['karte', 'begriffsnetz'];
const VORHER = Object.fromEntries(KS.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
fs.mkdirSync(SHOTS, { recursive: true });

const GRAZ = { lat: 47.0707, lon: 15.4395 };
const P182_BLOECKE = JSON.stringify([
  {
    id: 'p182-pin', typ: 'karte', titel: 'P182 Landeshauptstädte', text: 'P182 Wo liegen die Städte?', modus: 'pin', ausschnitt: 'oesterreich', toleranzKm: 25, zeitregler: false,
    orte: [
      { ort: 'Wien', lat: 48.2082, lon: 16.3738, titel: 'Bundeshauptstadt', text: 'P182 Wien liegt an der Donau.', jahr: null },
      { ort: 'Graz', lat: GRAZ.lat, lon: GRAZ.lon, titel: 'Steiermark', text: 'P182 Graz liegt an der Mur.', jahr: null },
    ],
  },
  {
    id: 'p182-zeit', typ: 'karte', titel: 'P182 Habsburg', text: '', modus: 'erkunden', ausschnitt: 'europa', toleranzKm: 150, zeitregler: true,
    orte: [
      { ort: 'Wien', lat: 48.21, lon: 16.37, titel: 'Wiener Kongress', text: 'P182 Europa wird neu geordnet.', jahr: 1815 },
      { ort: 'Madrid', lat: 40.42, lon: -3.7, titel: 'Spanische Linie', text: 'P182 Karl V. herrscht auch über Spanien.', jahr: 1516 },
      { ort: 'Prag', lat: 50.08, lon: 14.44, titel: 'Prager Fenstersturz', text: 'P182 Beginn des Dreißigjährigen Kriegs.', jahr: 1618 },
      { ort: 'Sarajevo', lat: 43.86, lon: 18.41, titel: 'Attentat', text: 'P182 Auslöser des Ersten Weltkriegs.', jahr: 1914 },
    ],
  },
  {
    id: 'p182-netz', typ: 'begriffsnetz', titel: 'P182 Die Zelle', text: 'P182 Setz die Begriffe ein.', modus: 'begriffe',
    knoten: [{ begriff: 'Zelle' }, { begriff: 'Zellkern', luecke: true }, { begriff: 'Erbinformation' }, { begriff: 'Zellmembran', luecke: true }, { begriff: 'Stoffaustausch' }, { begriff: 'Mitochondrien', luecke: true }, { begriff: 'Energie' }],
    kanten: [
      { von: 'Zelle', nach: 'Zellkern', text: 'enthält' }, { von: 'Zellkern', nach: 'Erbinformation', text: 'speichert' },
      { von: 'Zelle', nach: 'Zellmembran', text: 'ist umgeben von' }, { von: 'Zellmembran', nach: 'Stoffaustausch', text: 'regelt' },
      { von: 'Zelle', nach: 'Mitochondrien', text: 'enthält' }, { von: 'Mitochondrien', nach: 'Energie', text: 'liefern' },
    ],
    ablenker: ['Zellwand'],
  },
  {
    id: 'p182-verb', typ: 'begriffsnetz', titel: 'P182 Wasserkreislauf', text: '', modus: 'verbindungen',
    knoten: [{ begriff: 'Meer' }, { begriff: 'Wolken' }, { begriff: 'Regen' }],
    kanten: [{ von: 'Meer', nach: 'Wolken', text: 'verdunstet zu', luecke: true }, { von: 'Wolken', nach: 'Regen', text: 'werden zu' }, { von: 'Regen', nach: 'Meer', text: 'fließt ins', luecke: true }],
    ablenker: ['gefriert zu'],
  },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p182%'), '[]'::jsonb) where ${SEITE_SQL}`);
const TESTDATEI = path.join(KARTEN, 'p182-test.pmtiles');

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

/** Web-Mercator wie lib/karte.ts: Bruchteil (0…1) der Kartenfläche für einen Ort im Österreich-Ausschnitt */
function anteil(lon, lat) {
  const m = (lo, la) => { const phi = (la * Math.PI) / 180; return { x: (lo + 180) / 360, y: (1 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / Math.PI) / 2 }; };
  const a = m(9.3, 49.1), z = m(17.35, 46.25);
  let x0 = a.x, x1 = z.x, y0 = a.y, y1 = z.y;
  const verh = (y1 - y0) / (x1 - x0);
  if (verh < 0.5) { const mi = (y0 + y1) / 2, h = (x1 - x0) * 0.5; y0 = mi - h / 2; y1 = mi + h / 2; }
  if (verh > 0.85) { const mi = (x0 + x1) / 2, w = (y1 - y0) / 0.85; x0 = mi - w / 2; x1 = mi + w / 2; }
  const p = m(lon, lat);
  return { fx: (p.x - x0) / (x1 - x0), fy: (p.y - y0) / (y1 - y0) };
}
/** ein Element ganz ins Bild (Fenster kurz höher) */
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2400 });
  await p.waitForTimeout(400);
  await el.screenshot({ path: path.join(SHOTS, name) });
  await p.setViewportSize(vp);
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P182_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  // es darf keine echte Kartendatei liegen (sonst wäre es nicht der Ersatz-Modus)
  const basisDa = fs.existsSync(path.join(KARTEN, 'basis.pmtiles'));
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    for (const k of KS) await stufe(admin, k, 'alle');

    console.log('1 Karte „Setz den Pin“ (Umrisskarte ohne Kartendatei)');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + SEITE);
    const pin = s.locator('section.kt-baustein').filter({ hasText: 'P182 Landeshauptstädte' });
    await pin.waitFor({ timeout: 15000 });
    pruef(!basisDa && (await pin.getAttribute('data-karte')) === 'svg', 'ohne Kartendatei: Umrisskarte (SVG)');
    pruef(await warte(async () => (await pin.locator('path.kt-land').count()) > 20, 8000), `Umrisse geladen (${await pin.locator('path.kt-land').count()} Länder)`);
    pruef((await pin.locator('path.kt-bl').count()) === 9, 'Österreich: 9 Bundesländer');
    pruef((await pin.locator('path.kt-land.at').count()) === 9, 'Österreich hervorgehoben (aus den Bundesländern)');
    pruef((await pin.locator('.kt-quelle').innerText()).includes('Natural Earth'), 'Quelle: Natural Earth');
    pruef((await pin.locator('[data-gesucht]').innerText()).includes('Wo liegt Wien?'), 'Aufgabe: Wo liegt Wien?');
    pruef(await pin.locator('[data-knopf="pruefen"]').isDisabled(), 'Prüfen erst nach dem Pin');
    const flaeche = pin.locator('.kt-flaeche');
    await flaeche.scrollIntoViewIfNeeded();
    await flaeche.focus();
    pruef((await flaeche.getAttribute('aria-label')).includes('Pfeiltasten'), 'Karte: aria-label mit Bedienung per Tastatur');
    for (let i = 0; i < 6; i++) await flaeche.press('ArrowRight');
    await flaeche.press('Enter');
    pruef((await pin.locator('[data-pin]').count()) === 1, 'Tastatur: Pin am Fadenkreuz gesetzt');
    await pin.locator('[data-knopf="pruefen"]').click();
    const erg1 = await pin.locator('.kt-pin-unten').getAttribute('data-ergebnis');
    const t1 = await pin.locator('.kt-ergebnis').innerText();
    pruef(['richtig', 'knapp', 'daneben'].includes(erg1) && /Dein Pin ist [\d.,]+ km entfernt/.test(t1) && t1.includes('erlaubt: 25 km'), `Rückmeldung mit Abstand: ${erg1} („${t1.replace(/\s+/g, ' ')}“)`);
    pruef((await pin.locator('[data-loesung]').count()) === 1 && (await pin.locator('line.kt-linie').count()) === 1, 'richtiger Ort und Linie stehen da');
    pruef((await pin.locator('.kt-info').innerText()).includes('P182 Wien liegt an der Donau'), 'Erklärung zum Ort');
    await bild(s, pin, 'p182-pin-hell.png');
    await pin.locator('[data-knopf="weiter"]').click();
    pruef((await pin.locator('[data-gesucht]').innerText()).includes('Wo liegt Graz?'), 'nächster Ort: Graz');
    const r = await flaeche.boundingBox();
    const g = anteil(GRAZ.lon, GRAZ.lat);
    await s.mouse.click(r.x + r.width * g.fx + 3, r.y + r.height * g.fy + 2);
    await pin.locator('[data-knopf="pruefen"]').click();
    pruef((await pin.locator('.kt-pin-unten').getAttribute('data-ergebnis')) === 'richtig', `Klick genau auf Graz: ${(await pin.locator('.kt-ergebnis').innerText()).replace(/\s+/g, ' ')}`);
    await pin.locator('[data-knopf="weiter"]').click();
    const fertig = await pin.locator('[data-fertig]').innerText();
    pruef(/Geschafft: [12] von 2 richtig/.test(fertig), `Auswertung: ${fertig}`);

    console.log('2 Erkunden mit Zeitregler, Aufdecken');
    const zeit = s.locator('section.kt-baustein').filter({ hasText: 'P182 Habsburg' });
    await zeit.scrollIntoViewIfNeeded();
    pruef((await zeit.getAttribute('data-modus')) === 'erkunden', 'Start-Modus Erkunden');
    pruef((await zeit.locator('[data-jahr]').innerText()) === 'bis 1516' && (await zeit.locator('.kt-marker').count()) === 1, 'Zeitregler am Anfang: bis 1516, 1 Marker');
    const regler = zeit.locator('.kt-zeit input[type=range]');
    await regler.focus();
    await regler.press('ArrowRight');
    pruef((await zeit.locator('.kt-marker').count()) === 2 && (await regler.getAttribute('aria-valuetext')) === 'bis 1618', 'Pfeiltaste: bis 1618, 2 Marker');
    await regler.press('End');
    pruef((await zeit.locator('.kt-marker').count()) === 4, 'Ende: alle 4 Orte');
    const prag = zeit.locator('.kt-marker[data-marker="Prag"]');
    pruef((await prag.getAttribute('aria-label')).includes('Prag (1618)'), 'Marker mit aria-label (Ort, Jahr)');
    await prag.focus();
    await prag.press('Enter');
    pruef((await zeit.locator('.kt-info').innerText()).includes('Prager Fenstersturz') && (await zeit.locator('.kt-info').innerText()).includes('Beginn des Dreißigjährigen'), 'Tastatur: Marker → Erklärung');
    pruef((await zeit.locator('.kt-marker[data-marker="Wien"] .kt-name').innerText()) === 'Wien', 'Namen neben den Markern');
    await bild(s, zeit, 'p182-erkunden-zeitregler-hell.png');
    await zeit.locator('[data-modus-knopf="aufdecken"]').click();
    pruef((await zeit.locator('.kt-marker').count()) === 0, 'Aufdecken: zuerst kein Ort');
    await zeit.locator('[data-knopf="naechster"]').click();
    pruef((await zeit.locator('.kt-marker').count()) === 1 && (await zeit.locator('.kt-info').getAttribute('data-ort')) === 'Madrid', 'Aufdecken nach Jahr: zuerst Madrid (1516)');
    await zeit.locator('[data-knopf="naechster"]').click();
    pruef((await zeit.locator('.kt-info').getAttribute('data-ort')) === 'Prag' && (await zeit.innerText()).includes('2 von 4 Orten'), 'dann Prag, „2 von 4 Orten aufgedeckt“');

    console.log('3 Kartendatei-Route (Range)');
    const head = await s.request.fetch(B + '/api/karten/basis.pmtiles', { method: 'HEAD' });
    pruef(head.status() === 404, `HEAD basis.pmtiles ohne Datei: ${head.status()}`);
    fs.mkdirSync(KARTEN, { recursive: true });
    fs.writeFileSync(TESTDATEI, Buffer.from(Array.from({ length: 1000 }, (_, i) => i % 256)));
    const teil = await s.request.get(B + '/api/karten/p182-test.pmtiles', { headers: { Range: 'bytes=10-19' } });
    const teilDaten = await teil.body();
    pruef(teil.status() === 206 && teil.headers()['content-range'] === 'bytes 10-19/1000' && teilDaten.length === 10 && teilDaten[0] === 10, `Range 10-19: ${teil.status()} ${teil.headers()['content-range']} (${teilDaten.length} Byte)`);
    pruef(teil.headers()['accept-ranges'] === 'bytes' && Boolean(teil.headers()['etag']), 'Accept-Ranges und ETag');
    const ende = await s.request.get(B + '/api/karten/p182-test.pmtiles', { headers: { Range: 'bytes=-5' } });
    pruef(ende.status() === 206 && ende.headers()['content-range'] === 'bytes 995-999/1000', 'Range -5: die letzten 5 Byte');
    const ganz = await s.request.get(B + '/api/karten/p182-test.pmtiles');
    pruef(ganz.status() === 200 && (await ganz.body()).length === 1000, 'ohne Range: ganze Datei (200)');
    const zuweit = await s.request.get(B + '/api/karten/p182-test.pmtiles', { headers: { Range: 'bytes=5000-' } });
    pruef(zuweit.status() === 416, `außerhalb: ${zuweit.status()}`);
    const fremd = await s.request.get(B + '/api/karten/..%2F..%2Fpackage.json');
    pruef(fremd.status() === 404, `fremder Pfad: ${fremd.status()}`);
    const ohneLogin = await b.newContext();
    const anon = await ohneLogin.request.get(B + '/api/karten/p182-test.pmtiles', { headers: { Range: 'bytes=0-9' } });
    pruef(anon.status() === 401, `ohne Login: ${anon.status()}`);
    await ohneLogin.close();
    const worker = await s.request.get(B + '/api/karten/maplibre-gl-worker.mjs');
    pruef(worker.status() === 200 && (worker.headers()['content-type'] || '').includes('javascript'), 'maplibre-Worker vom eigenen Server');
    fs.rmSync(TESTDATEI, { force: true });

    console.log('4 Begriffsnetz: Lücken einsetzen und prüfen');
    const netz = s.locator('section.bn-baustein[data-modus="begriffe"]');
    await netz.scrollIntoViewIfNeeded();
    pruef((await netz.getAttribute('data-art')) === 'quer', 'Desktop: Layout quer');
    pruef((await netz.locator('.bn-knoten:not(.bn-luecke)').count()) === 4 && (await netz.locator('[data-luecke]').count()) === 3, '4 Begriffe, 3 Lücken');
    pruef((await netz.locator('line.bn-kante').count()) === 6 && (await netz.locator('.bn-label').count()) === 6, '6 Pfeile mit Beschriftung');
    const chips = await netz.locator('[data-chip]').allInnerTexts();
    pruef(chips.length === 4 && chips.includes('Zellwand'), `Ablage: ${chips.join(', ')}`);
    // Ablenker falsch einsetzen (Antippen + Antippen)
    await netz.locator('[data-chip="Zellwand"]').click();
    pruef((await netz.locator('[data-chip="Zellwand"]').getAttribute('aria-pressed')) === 'true', 'Antippen: Begriff ausgewählt');
    await netz.locator('[data-luecke="Zellkern"]').click();
    pruef((await netz.locator('[data-luecke="Zellkern"]').innerText()).includes('Zellwand') && (await netz.locator('[data-chip="Zellwand"]').count()) === 0, 'Antippen der Lücke: eingesetzt, aus der Ablage weg');
    // Tastatur: Leertaste wählt, Enter setzt ein
    await netz.locator('[data-chip="Zellmembran"]').focus();
    await s.keyboard.press('Space');
    await netz.locator('[data-luecke="Zellmembran"]').focus();
    await s.keyboard.press('Enter');
    pruef((await netz.locator('[data-luecke="Zellmembran"]').getAttribute('aria-label')).includes('Zellmembran'), 'Tastatur: Zellmembran eingesetzt');
    await netz.locator('[data-knopf="pruefen"]').click();
    pruef((await netz.locator('[data-luecke="Zellmembran"]').getAttribute('class')).includes('richtig'), 'Prüfen: Zellmembran richtig');
    pruef((await netz.locator('[data-luecke="Zellkern"]').getAttribute('class')).includes('falsch') && (await netz.locator('[data-luecke="Zellkern"] .bn-loesung').innerText()) === 'richtig: Zellkern', 'Zellwand falsch → „richtig: Zellkern“');
    pruef((await netz.locator('.bn-ergebnis').innerText()) === '1 von 3 richtig', `Ergebnis: ${await netz.locator('.bn-ergebnis').innerText()}`);
    await bild(s, netz, 'p182-begriffsnetz-geprueft-hell.png');
    await netz.getByRole('button', { name: 'Nochmal' }).click();
    pruef((await netz.locator('[data-chip]').count()) === 4, 'Nochmal: alle Begriffe wieder in der Ablage');
    // Ziehen mit der Maus
    const quelle = await netz.locator('[data-chip="Mitochondrien"]').boundingBox();
    const ziel = await netz.locator('[data-luecke="Mitochondrien"]').boundingBox();
    await s.mouse.move(quelle.x + quelle.width / 2, quelle.y + quelle.height / 2);
    await s.mouse.down();
    await s.mouse.move(quelle.x + 30, quelle.y - 20, { steps: 4 });
    await s.mouse.move(ziel.x + ziel.width / 2, ziel.y + ziel.height / 2, { steps: 10 });
    await s.mouse.up();
    pruef((await netz.locator('[data-luecke="Mitochondrien"]').innerText()).includes('Mitochondrien'), 'Ziehen: Mitochondrien eingesetzt');
    for (const x of ['Zellkern', 'Zellmembran']) {
      await netz.locator(`[data-chip="${x}"]`).click();
      await netz.locator(`[data-luecke="${x}"]`).click();
    }
    await netz.locator('[data-knopf="pruefen"]').click();
    pruef((await netz.locator('.bn-ergebnis').innerText()) === 'Alles richtig!', 'alles richtig');
    const verb = s.locator('section.bn-baustein[data-modus="verbindungen"]');
    await verb.scrollIntoViewIfNeeded();
    const wahl = verb.locator('[data-kante] select');
    pruef((await wahl.count()) === 2, 'Verbindung beschriften: 2 Auswahlfelder');
    const opts = await wahl.first().locator('option').allInnerTexts();
    pruef(opts.includes('gefriert zu') && opts.includes('verdunstet zu') && opts.includes('fließt ins'), `Auswahl: ${opts.join(' | ')}`);
    pruef((await wahl.first().getAttribute('aria-label')) === 'Verbindung von Meer nach Wolken', 'Auswahl mit aria-label');
    await wahl.nth(0).selectOption('verdunstet zu');
    await wahl.nth(1).selectOption('gefriert zu');
    await verb.locator('[data-knopf="pruefen"]').click();
    pruef((await verb.locator('.bn-ergebnis').innerText()) === '1 von 2 richtig' && (await verb.locator('.bn-label-luecke.falsch .bn-loesung').innerText()) === 'richtig: fließt ins', 'Verbindungen: 1 von 2, Lösung beim falschen');

    console.log('5 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
    seiten.push(h);
    await h.goto(B + SEITE);
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const hk = h.locator('section.kt-baustein').filter({ hasText: 'P182 Landeshauptstädte' });
    await hk.waitFor({ timeout: 15000 });
    await warte(async () => (await hk.locator('path.kt-land').count()) > 20, 8000);
    const hn = h.locator('section.bn-baustein[data-modus="begriffe"]');
    await hn.scrollIntoViewIfNeeded();
    await h.waitForTimeout(600);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, `Handy: kein waagrechtes Scrollen (${await h.evaluate(() => document.documentElement.scrollWidth)} px)`);
    pruef((await hn.getAttribute('data-art')) === 'hoch', 'Handy: Begriffsnetz hochkant');
    const kasten = await hn.locator('.bn-knoten').evaluateAll((l) => l.map((e) => e.getBoundingClientRect()));
    let ueber = 0;
    for (let i = 0; i < kasten.length; i++) for (let j = i + 1; j < kasten.length; j++) { const a = kasten[i], c = kasten[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) ueber++; }
    pruef(ueber === 0 && kasten.every((k) => k.width >= 90), `Handy: Begriffe überlappen nicht, breit genug (${Math.round(Math.min(...kasten.map((k) => k.width)))} px)`);
    const chipH = await hn.locator('[data-chip]').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height));
    pruef(chipH.every((x) => x >= 36), 'Handy: Begriffe in der Ablage groß genug');
    const farben = await hn.locator('.bn-knoten').first().evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    pruef(farben[0] !== farben[1], `dunkel: Text ${farben[0]} auf ${farben[1]}`);
    await hn.locator('[data-chip="Zellkern"]').tap();
    await hn.locator('[data-luecke="Zellkern"]').tap();
    pruef((await hn.locator('[data-luecke="Zellkern"]').innerText()).includes('Zellkern'), 'Handy: Antippen + Antippen');
    await bild(h, hn, 'p182-begriffsnetz-handy-dunkel.png');
    await hk.scrollIntoViewIfNeeded();
    const hr = await hk.locator('.kt-flaeche').boundingBox();
    await h.mouse.click(hr.x + hr.width * 0.8, hr.y + hr.height * 0.4);
    await hk.locator('[data-knopf="pruefen"]').click();
    pruef((await hk.locator('.kt-pin-unten').getAttribute('data-ergebnis')) !== null, 'Handy: Pin setzen und prüfen');
    await bild(h, hk, 'p182-pin-handy-dunkel.png');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const dz = d.locator('section.kt-baustein').filter({ hasText: 'P182 Habsburg' });
    await dz.waitFor({ timeout: 15000 });
    await warte(async () => (await dz.locator('path.kt-land').count()) > 20, 8000);
    await dz.locator('.kt-zeit input[type=range]').focus();
    await d.keyboard.press('End');
    await dz.locator('.kt-marker[data-marker="Wien"]').click();
    await bild(d, dz, 'p182-erkunden-dunkel.png');
    await bild(d, d.locator('section.bn-baustein[data-modus="begriffe"]'), 'p182-begriffsnetz-dunkel.png');

    console.log('6 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p182-netz"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const pal = await palette(admin);
    pruef(pal.includes('karte') && pal.includes('begriffsnetz'), 'Palette: Karte und Begriffsnetz');
    pruef((await admin.locator('.bkx-palette').innerText()).includes('Karte mit Orten'), 'Palette: „Karte mit Orten“');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p182-netz"] .bn-baustein').count()) === 1, 'Vorschau: Begriffsnetz interaktiv');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p182-pin"] .kt-baustein').count()) === 1, 'Vorschau: Karte interaktiv');
    await admin.locator('.bkx-blatt [data-puck-component="p182-netz"]').click();
    const anordnung = admin.locator('[data-feld="netz-anordnung"]');
    await anordnung.waitFor({ timeout: 10000 });
    pruef((await anordnung.locator('[data-anordnung]').count()) === 7, 'Feld „Anordnung“: 7 Begriffe zum Ziehen');
    await anordnung.locator('[data-anordnung="Energie"]').focus();
    await admin.keyboard.press('ArrowLeft');
    pruef(await warte(async () => (await anordnung.innerText()).includes('Eigene Anordnung gespeichert'), 4000), 'Pfeiltaste verschiebt → eigene Anordnung');
    const selects = await admin.locator('select').evaluateAll((l) => l.flatMap((s) => [...s.options].map((o) => o.label || o.textContent)));
    pruef(selects.includes('Lücken-Begriffe (Begriffe einsetzen)'), 'Feld: Modus');
    const verbFeld = admin.getByText('Zelle – enthält → Zellkern', { exact: true }).first();
    pruef((await verbFeld.count()) === 1, 'Feld: Verbindungen als „A – Text → B“');
    await verbFeld.click();
    await admin.waitForTimeout(400);
    const selects2 = await admin.locator('select').evaluateAll((l) => l.flatMap((s) => [...s.options].map((o) => o.label || o.textContent)));
    pruef(selects2.includes('Zellmembran') && selects2.includes('Mitochondrien'), 'Verbindung: Von/Nach als Auswahl der Begriffe');
    await admin.screenshot({ path: path.join(SHOTS, 'p182-baukasten-begriffsnetz.png') });
    await admin.locator('.bkx-blatt [data-puck-component="p182-zeit"]').click();
    await admin.waitForTimeout(800);
    const feldText = await admin.locator('body').innerText();
    pruef(feldText.includes('Kartenausschnitt') && feldText.includes('Zeitregler') && feldText.includes('Orte (höchstens 40)'), 'Felder der Karte: Ausschnitt, Zeitregler, Orte');
    await admin.screenshot({ path: path.join(SHOTS, 'p182-baukasten-karte.png') });

    console.log('7 Schalter aus');
    for (const k of KS) await stufe(admin, k, 'aus');
    await s.goto(B + SEITE);
    await s.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await s.locator('section.kt-baustein, section.bn-baustein').count()) === 0, 'aus: keine Karte, kein Netz');
    const ek = s.locator('.fb-ersatz[data-ersatz="karte"]');
    pruef((await ek.count()) === 2, 'aus: zwei Karten als Text');
    const ekt = await ek.nth(1).innerText();
    pruef(ekt.includes('1516 Madrid – Spanische Linie') && ekt.includes('48,21° N, 16,37° O'), `aus: Orte nach Jahr mit Koordinaten („${ekt.replace(/\s+/g, ' ').slice(0, 110)}…“)`);
    const en = await s.locator('.fb-ersatz[data-ersatz="begriffsnetz"]').first().innerText();
    pruef(en.includes('Zelle – enthält → Zellkern') && en.includes('Mitochondrien – liefern → Energie'), 'aus: „A – Verbindung → B“');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p182-netz"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const pal2 = await palette(admin);
    pruef(!pal2.includes('karte') && !pal2.includes('begriffsnetz'), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    fs.rmSync(TESTDATEI, { force: true });
    for (const k of KS) {
      const v = VORHER[k] || 'tester';
      sql(`insert into funktion_schalter (schluessel, stufe) values ('${k}', '${v}') on conflict (schluessel) do update set stufe = '${v}'`);
    }
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

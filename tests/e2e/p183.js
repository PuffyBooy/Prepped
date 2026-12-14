// p183 · Bilder-Bausteine (Schalter „bild_antippen“ und „bilder_quiz“) – lib/bloecke.ts, components/bloecke/BildAntippen.tsx,
//   components/bloecke/BilderQuiz.tsx, Baukasten-Felder (lib/baukasten/puck-config.tsx, components/baukasten/AntippStellenFeld.tsx)
// Testbild: wird hier als PNG erzeugt (640 × 420, Zelle mit Kern und Vakuole) und als Material von lehrerin angelegt
// (eines davon mit Lizenz-Schnappschuss wie ein freies Bild); Bausteine per SQL in stoff_seite (wie p160).
// 1 Lernseite „Erkunden“: zwei Punkte auf dem Bild, eine Stelle nur in der Liste (Hinweis), Punkt antippen → Erklärung,
//   „x von 3 angeschaut“, Tastatur (Enter auf dem Punkt)
// 2 „Üben“ (Tipp auf …): Treffer im Bereich → Erklärung; Daneben (Kreuz), zweimal daneben → Stelle wird gezeigt;
//   Ergebnis „1 von 2 beim ersten Versuch“
// 3 „Üben“ (zuordnen, nur Üben, freies Bild): Begriff antippen + Nummer, Ziehen mit der Maus, Tastatur → „Alles richtig!“;
//   Nochmal und vertauscht → „1 von 3 richtig“ mit Lösung; Lizenzzeile und „Bild melden“ unter dem Bild
// 4 Bilder-Quiz: Bild-Antworten (Text erst nach dem Prüfen), Prüfen ohne Wahl → Hinweis, falsch → Erklärung,
//   Frage mit Bild + Text-Antworten richtig → Ergebnis 1 von 2; Lizenzzeile je Bild
// 5 Handy (390 px) und dunkel: kein waagrechtes Scrollen, Punkte und Antworten groß genug; Screenshots
// 6 Baukasten (Admin): Palette „Bilder“, Felder Bild/Alt-Text/Stellen, Punkt aufs Bild setzen, Punkt ziehen, Pfeiltaste,
//   Warnung bei fehlendem Alt-Text
// 7 Schalter aus: Bild + nummerierte Liste bzw. Fragen mit Lösung, nicht in der Palette
// Am Ende: Bausteine, Material und Testbild weg, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P183_BILDER || path.join(__dirname, 'shots');
const ALEX = '/mnt/project-files/interaktiv-ausbau/bilder/';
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

/* ---------- Testbild: PNG ohne Bibliothek (RGB, Filter 0) ---------- */
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(typ, daten) {
  const l = Buffer.alloc(4); l.writeUInt32BE(daten.length);
  const td = Buffer.concat([Buffer.from(typ), daten]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td));
  return Buffer.concat([l, td, c]);
}
function testbild(W, H) {
  const roh = Buffer.alloc((W * 3 + 1) * H);
  const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
  for (let y = 0; y < H; y++) {
    roh[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      let f = [236, 244, 226]; // Hintergrund
      const zelle = ell(x, y, W / 2, H / 2, W * 0.46, H * 0.44);
      if (zelle < 1) f = zelle > 0.9 ? [74, 122, 52] : [196, 226, 170]; // Zellwand + Zellplasma
      if (ell(x, y, W * 0.7, H * 0.6, W * 0.13, H * 0.18) < 1) f = [150, 196, 232]; // Vakuole
      if (ell(x, y, W * 0.3, H * 0.4, W * 0.07, H * 0.1) < 1) f = [120, 70, 150]; // Zellkern
      const o = y * (W * 3 + 1) + 1 + x * 3;
      roh[o] = f[0]; roh[o + 1] = f[1]; roh[o + 2] = f[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(roh)), chunk('IEND', Buffer.alloc(0))]);
}

const KEYS = ['bild_antippen', 'bilder_quiz'];
const VORHER = Object.fromEntries(KEYS.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
const L = sql(`select id from "user" where username='lehrerin'`);
const DATEI = 'p183-zelle.png';
const UPLOAD = path.join(__dirname, '..', '..', 'uploads', 'material');
fs.mkdirSync(SHOTS, { recursive: true });
let alexOk = true;
try { fs.mkdirSync(ALEX, { recursive: true }); } catch { alexOk = false; }

const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p183%'), '[]'::jsonb) where ${SEITE_SQL}`);
const materialWeg = () => sql(`delete from material where titel like 'P183%'`);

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
/** ein Element ganz ins Bild (Fenster kurz höher), Kopie für Alex */
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2400 });
  await p.waitForTimeout(400);
  await el.screenshot({ path: path.join(SHOTS, `p183-${name}`) });
  if (alexOk) try { fs.copyFileSync(path.join(SHOTS, `p183-${name}`), ALEX + name); } catch { alexOk = false; }
  await p.setViewportSize(vp);
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);
/** auf eine Stelle des Bildes klicken (Prozent der angezeigten Größe) */
async function tippe(p, img, x, y) {
  await img.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(150);
  const r = await img.boundingBox();
  await p.mouse.click(r.x + (r.width * x) / 100, r.y + (r.height * y) / 100);
}
async function mitte(loc) { await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })); const r = await loc.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }
async function ziehe(p, von, nach) {
  await nach.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(150);
  const box = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const a = await box(von), z = await box(nach);
  await p.mouse.move(a.x, a.y); await p.mouse.down();
  for (let i = 1; i <= 8; i++) await p.mouse.move(a.x + ((z.x - a.x) * i) / 8, a.y + ((z.y - a.y) * i) / 8);
  await p.mouse.up();
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  materialWeg();
  fs.mkdirSync(UPLOAD, { recursive: true });
  const png = testbild(640, 420);
  fs.writeFileSync(path.join(UPLOAD, DATEI), png);
  const mat = (titel) => Number(sql(`insert into material (besitzer_id, art, titel, dateiname, datei, typ, groesse) values ('${L}', 'datei', '${titel}', 'zelle.png', '${DATEI}', 'image/png', ${png.length}) returning id`).split('\n')[0]);
  const M1 = mat('P183 Pflanzenzelle'), M2 = mat('P183 Freie Zelle'), M3 = mat('P183 Tierzelle'), M4 = mat('P183 Mitochondrium');
  sql(`insert into webbild (material_id, quelle, quelle_name, schluessel, datei_seite, titel, urheber, lizenz, lizenz_url, lizenz_art) values
    (${M2}, 'commons', 'Wikimedia Commons', 'commons:p183', 'https://commons.wikimedia.org/wiki/File:P183.png', 'P183 Zelle frei', 'P183 Urheberin', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'cc-by-sa')`);
  const BLOECKE = JSON.stringify([
    {
      id: 'p183-ba1', typ: 'bild_antippen', titel: 'P183 Die Pflanzenzelle', materialId: M1, alt: 'Schema einer Pflanzenzelle', text: 'Tipp auf die Punkte.', modus: 'beides', uebung: 'antippen',
      stellen: [
        { titel: 'Zellkern', text: 'P183 Steuerzentrale der Zelle', x: 30, y: 40, r: 6 },
        { titel: 'Vakuole', text: 'P183 Speicher für Zellsaft', x: 70, y: 60, r: 12 },
        { titel: 'Zellwand', text: 'P183 gibt Halt', x: null, y: null, r: 6 },
      ],
    },
    {
      id: 'p183-ba2', typ: 'bild_antippen', titel: 'P183 Beschriften', materialId: M2, alt: 'Zelle (freies Bild)', text: '', modus: 'ueben', uebung: 'zuordnen',
      stellen: [
        { titel: 'Zellkern', text: '', x: 30, y: 40, r: 6 },
        { titel: 'Vakuole', text: '', x: 70, y: 60, r: 10 },
        { titel: 'Zellwand', text: '', x: 50, y: 6, r: 6 },
      ],
    },
    {
      id: 'p183-bq', typ: 'bilder_quiz', titel: 'P183 Zellen erkennen', fragen: [
        { frage: 'Welche Zelle ist pflanzlich?', materialId: 0, alt: '', antworten: [{ text: 'Tierzelle', materialId: M3, alt: 'Zelle A' }, { text: 'Pflanzenzelle', materialId: M2, alt: 'Zelle B' }], richtig: 1, erklaerung: 'P183 Pflanzenzellen haben eine Zellwand.' },
        { frage: 'Was zeigt das Bild?', materialId: M4, alt: '', antworten: [{ text: 'Eine Pflanzenzelle', materialId: 0, alt: '' }, { text: 'Ein Atom', materialId: 0, alt: '' }], richtig: 0, erklaerung: '' },
      ],
    },
  ]).replace(/'/g, "''");
  sql(`update stoff_seite set bloecke = bloecke || '${BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    for (const k of KEYS) await stufe(admin, k, 'alle');

    console.log('1 Erkunden');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + SEITE);
    const ba = s.locator('section[data-bild-antippen="p183-ba1"]');
    await ba.waitFor({ timeout: 15000 });
    await ba.scrollIntoViewIfNeeded();
    const img = ba.locator('.ba-flaeche img');
    await warte(async () => (await img.evaluate((e) => e.complete && e.naturalWidth)) > 0);
    pruef((await img.getAttribute('src')) === `/api/material/${M1}` && (await img.getAttribute('alt')) === 'Schema einer Pflanzenzelle', 'Bild aus dem Material mit Alt-Text');
    pruef((await img.evaluate((e) => e.naturalWidth)) === 640, 'Bild geladen (640 px)');
    pruef((await ba.locator('.ba-punkt').count()) === 2, 'zwei Punkte auf dem Bild (Zellwand ohne Position)');
    pruef((await ba.locator('[data-liste]').count()) === 3 && (await ba.locator('.ba-alle').innerText()).includes('noch nicht auf dem Bild'), 'Liste mit 3 Stellen und Hinweis');
    const p0 = ba.locator('.ba-punkt[data-stelle="0"]');
    const lage = await p0.evaluate((e) => [e.style.left, e.style.top]);
    pruef(lage[0] === '30%' && lage[1] === '40%', `Punkt in Prozent gesetzt (${lage})`);
    await p0.click();
    pruef((await ba.locator('.ba-info').innerText()).includes('P183 Steuerzentrale') && (await p0.getAttribute('aria-pressed')) === 'true', 'Punkt antippen → Erklärung');
    await ba.locator('.ba-punkt[data-stelle="1"]').focus();
    await s.keyboard.press('Enter');
    pruef((await ba.locator('.ba-info').innerText()).includes('P183 Speicher'), 'Tastatur: Enter auf dem Punkt');
    await ba.locator('[data-liste="2"]').click();
    pruef((await ba.locator('.ba-info').innerText()).includes('P183 gibt Halt'), 'Listeneintrag ohne Position → Erklärung');
    pruef((await ba.locator('.ba-stand').innerText()).includes('3 von 3'), '„3 von 3 angeschaut“');
    await ba.locator('.ba-punkt[data-stelle="0"]').click();
    await bild(s, ba, '01-bild-antippen-erkunden-hell.png');

    console.log('2 Üben: Tipp auf …');
    await ba.locator('[data-modus-knopf="ueben"]').click();
    const ue = ba.locator('.ba-ueben');
    await ue.waitFor();
    const koord = { Zellkern: [30, 40], Vakuole: [70, 60] };
    const uimg = ue.locator('.ba-flaeche img');
    await warte(async () => (await uimg.evaluate((e) => e.complete && e.naturalWidth)) > 0);
    pruef((await ue.locator('.ba-punkt.ba-versteckt').count()) === 2, 'Punkte im Üben versteckt');
    let ziel = (await ue.locator('[data-ziel]').innerText()).trim();
    await tippe(s, uimg, koord[ziel][0] + 2, koord[ziel][1] + 1);
    pruef((await ue.getAttribute('data-zustand')) === 'treffer', `Treffer im Bereich (${ziel}, knapp neben der Mitte; ${await ue.getAttribute('data-zustand')}, ${JSON.stringify(await uimg.boundingBox())})`);
    pruef((await ue.locator('.ba-rueckmeldung').innerText()).includes('Treffer') && (await ue.locator('.ba-rueckmeldung .bk-erklaerung').count()) === 1, 'Treffer! mit Erklärung');
    await bild(s, ba, '02-bild-antippen-treffer-hell.png');
    await ue.locator('[data-knopf="weiter"]').click();
    ziel = (await ue.locator('[data-ziel]').innerText()).trim();
    await tippe(s, uimg, 4, 95);
    pruef((await ue.locator('[data-rueckmeldung]').getAttribute('data-rueckmeldung')) === 'daneben' && (await ue.locator('[data-tipp]').count()) === 1, 'Daneben (mit Kreuz)');
    await tippe(s, uimg, 96, 5);
    pruef((await ue.getAttribute('data-zustand')) === 'aufgeloest' && (await ue.locator('.ba-punkt.zeigen').count()) === 1, 'zweimal daneben → Stelle wird gezeigt');
    await bild(s, ba, '03-bild-antippen-daneben-hell.png');
    await ue.locator('[data-knopf="weiter"]').click();
    const erg = ba.locator('.ba-ergebnis');
    pruef((await erg.getAttribute('data-ergebnis')) === '1/2' && (await erg.innerText()).includes('1 von 2 beim ersten Versuch'), 'Ergebnis 1 von 2 beim ersten Versuch');

    console.log('3 Üben: zuordnen');
    const bz = s.locator('section[data-bild-antippen="p183-ba2"]');
    await bz.scrollIntoViewIfNeeded();
    pruef((await bz.locator('[data-modus-knopf]').count()) === 0 && (await bz.locator('.ba-zuordnen').count()) === 1, 'nur Üben: gleich die Zuordnung');
    pruef((await bz.locator('[data-webbild]').count()) === 1 && (await bz.locator('[data-webbild]').innerText()).includes('P183 Urheberin') && (await bz.locator('[data-aktion="bild-melden"]').count()) === 1, 'Lizenzzeile und „Bild melden“ unter dem freien Bild');
    await warte(async () => (await bz.locator('.ba-flaeche img').evaluate((e) => e.complete && e.naturalWidth)) > 0);
    await bz.locator('[data-begriff="Zellkern"]').click();
    await bz.locator('.ba-punkt[data-stelle="0"]').click();
    pruef((await bz.locator('[data-zeile="0"]').innerText()).includes('Zellkern'), 'Begriff antippen + Nummer antippen');
    await ziehe(s, bz.locator('[data-begriff="Vakuole"]'), bz.locator('.ba-punkt[data-stelle="1"]'));
    pruef((await bz.locator('[data-zeile="1"]').innerText()).includes('Vakuole'), 'Begriff mit der Maus auf die Nummer gezogen');
    await bz.locator('[data-begriff="Zellwand"]').focus();
    await s.keyboard.press('Enter');
    await bz.locator('.ba-punkt[data-stelle="2"]').focus();
    await s.keyboard.press('Enter');
    pruef((await bz.locator('[data-zeile="2"]').innerText()).includes('Zellwand'), 'Tastatur: Begriff und Nummer mit Enter');
    await bz.locator('[data-knopf="pruefen"]').click();
    pruef((await bz.locator('.fb-ergebnis').innerText()).includes('Alles richtig'), 'Prüfen: Alles richtig!');
    await bild(s, bz, '04-bild-zuordnen-richtig-hell.png');
    await bz.locator('[data-knopf="nochmal"]').click();
    await bz.locator('[data-begriff="Vakuole"]').click();
    await bz.locator('.ba-punkt[data-stelle="0"]').click();
    await bz.locator('[data-begriff="Zellkern"]').click();
    await bz.locator('.ba-punkt[data-stelle="1"]').click();
    await bz.locator('[data-begriff="Zellwand"]').click();
    await bz.locator('.ba-punkt[data-stelle="2"]').click();
    await bz.locator('[data-knopf="pruefen"]').click();
    pruef((await bz.locator('.fb-ergebnis').innerText()).includes('1 von 3 richtig') && (await bz.locator('[data-zeile="0"]').innerText()).includes('richtig: Zellkern'), 'vertauscht: 1 von 3 richtig, Lösung steht da');
    await bild(s, bz, '05-bild-zuordnen-falsch-hell.png');

    console.log('4 Bilder-Quiz');
    const q = s.locator('section[data-bilder-quiz="p183-bq"]');
    await q.scrollIntoViewIfNeeded();
    pruef((await q.locator('.bq-karte').count()) === 2 && (await q.locator('.bq-karte img').count()) === 2, 'Frage 1: zwei Bild-Antworten');
    pruef((await q.locator('.bq-unterschrift').count()) === 0, 'Antwort-Text vor dem Prüfen verborgen');
    pruef((await q.locator('.bq-karte').first().getAttribute('aria-label')) === 'Antwort A: Zelle A', 'Bild-Antwort mit Alt-Text als Name');
    pruef((await q.locator('[data-lizenz-fuer="Antwort B"] [data-webbild]').count()) === 1, 'Lizenzzeile für das freie Bild (Antwort B)');
    await q.locator('[data-knopf="pruefen"]').click();
    pruef((await q.locator('[data-rueckmeldung]').getAttribute('data-rueckmeldung')) === 'leer', 'Prüfen ohne Wahl → Hinweis');
    await q.locator('.bq-karte[data-antwort="0"]').click();
    await q.locator('[data-knopf="pruefen"]').click();
    pruef((await q.locator('[data-rueckmeldung]').getAttribute('data-rueckmeldung')) === 'falsch' && (await q.innerText()).includes('Richtig ist B'), 'falsch: „Richtig ist B.“');
    pruef((await q.innerText()).includes('P183 Pflanzenzellen haben eine Zellwand') && (await q.locator('.bq-unterschrift').count()) === 2, 'Erklärung und Antwort-Texte nach dem Prüfen');
    await bild(s, q, '06-bilder-quiz-falsch-hell.png');
    await q.locator('[data-knopf="weiter"]').click();
    pruef((await q.locator('.bq-fragebild img').count()) === 1 && (await q.locator('.bk-antwort').count()) === 2, 'Frage 2: Bild zur Frage, Text-Antworten');
    await q.locator('.bk-antwort[data-antwort="0"]').click();
    await q.locator('[data-knopf="pruefen"]').click();
    pruef((await q.locator('[data-rueckmeldung]').getAttribute('data-rueckmeldung')) === 'richtig', 'richtig');
    await q.locator('[data-knopf="weiter"]').click();
    pruef((await q.getAttribute('data-ergebnis')) === '1/2' && (await q.innerText()).includes('1 von 2 richtig'), 'Ergebnis: 1 von 2 richtig');

    console.log('5 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    seiten.push(h);
    await h.goto(B + SEITE);
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const hb = h.locator('section[data-bild-antippen="p183-ba1"]');
    await hb.waitFor({ timeout: 15000 });
    await hb.scrollIntoViewIfNeeded();
    await warte(async () => (await hb.locator('.ba-flaeche img').evaluate((e) => e.complete && e.naturalWidth)) > 0);
    await hb.locator('.ba-punkt[data-stelle="1"]').click();
    await h.waitForTimeout(400);
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 391, `Handy: kein waagrechtes Scrollen (${breit} px)`);
    const groesse = await hb.locator('.ba-punkt').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height));
    pruef(groesse.every((x) => x >= 28), `Handy: Punkte groß genug (${groesse.map(Math.round).join(', ')} px)`);
    const farben = await hb.locator('.ba-info').evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    pruef(farben[0] !== farben[1], `dunkel: Text ${farben[0]} auf ${farben[1]}`);
    await bild(h, hb, '07-bild-antippen-handy-dunkel.png');
    // Üben am Handy: Tippen (Treffer) klappt auch bei kleinem Bild
    await hb.locator('[data-modus-knopf="ueben"]').click();
    const hu = hb.locator('.ba-ueben');
    const hz = (await hu.locator('[data-ziel]').innerText()).trim();
    await tippe(h, hu.locator('.ba-flaeche img'), koord[hz][0], koord[hz][1]);
    pruef((await hu.getAttribute('data-zustand')) === 'treffer', 'Handy: Treffer');
    await bild(h, hb, '08-bild-antippen-ueben-handy-dunkel.png');
    const hq = h.locator('section[data-bilder-quiz="p183-bq"]');
    await hq.scrollIntoViewIfNeeded();
    const karten = await hq.locator('.bq-karte').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().width));
    pruef(karten.length === 2 && karten.every((x) => x >= 120), `Handy: Bild-Antworten nebeneinander, breit genug (${karten.map(Math.round).join(', ')} px)`);
    await hq.locator('.bq-karte[data-antwort="1"]').click();
    await hq.locator('[data-knopf="pruefen"]').click();
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy-Quiz: kein waagrechtes Scrollen');
    await bild(h, hq, '09-bilder-quiz-handy-dunkel.png');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const dz = d.locator('section[data-bild-antippen="p183-ba2"]');
    await dz.waitFor({ timeout: 15000 });
    await dz.scrollIntoViewIfNeeded();
    await dz.locator('[data-begriff="Zellkern"]').click();
    await dz.locator('.ba-punkt[data-stelle="0"]').click();
    await d.waitForTimeout(500);
    await bild(d, dz, '10-bild-zuordnen-dunkel.png');
    await bild(d, d.locator('section[data-bilder-quiz="p183-bq"]'), '11-bilder-quiz-dunkel.png');

    console.log('6 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p183-ba1"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const pal = await palette(admin);
    pruef(pal.includes('bild_antippen') && pal.includes('bilder_quiz'), 'Palette: Bild mit Antippstellen und Bilder-Quiz');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p183-bq"] [data-alt-fehlt]').innerText()).includes('Frage 2'), 'Vorschau warnt: Alt-Text fehlt (Frage 2)');
    await admin.locator('.bkx-blatt [data-puck-component="p183-ba1"] h3').click();
    const feld = admin.locator('[data-feld="antipp-stellen"]');
    await feld.waitFor({ timeout: 10000 });
    pruef((await admin.locator('select[data-feld="bild-wahl"]').count()) >= 1 && (await admin.locator('input[data-feld="alt"]').inputValue()) === 'Schema einer Pflanzenzelle', 'Felder: Bild, Alt-Text, Stellen');
    const fimg = feld.locator('[data-bap-bild] img');
    if (!(await feld.locator('[data-bap-bild]').count())) console.log('DEBUG Feld:', (await feld.innerText()).slice(0, 300), await admin.locator('select[data-feld="bild-wahl"]').first().evaluate((e) => e.value + ' / ' + [...e.options].map((o) => o.value).join(',')));
    await fimg.scrollIntoViewIfNeeded();
    await warte(async () => (await fimg.evaluate((e) => e.complete && e.naturalWidth)) > 0);
    pruef((await feld.locator('[data-bap-punkt]').count()) === 2, 'Stellen-Editor: zwei Punkte auf dem Bild');
    // Zellwand (ohne Position) wählen und aufs Bild setzen
    await feld.locator('[data-bap-eintrag="2"] input').first().click();
    await tippe(admin, fimg, 50, 6);
    pruef(await warte(async () => (await feld.locator('[data-bap-punkt]').count()) === 3), 'Stelle ohne Position aufs Bild gesetzt');
    pruef((await feld.locator('input[name$=".2.y"]').inputValue()) === '6', `y = 6 % (${await feld.locator('input[name$=".2.y"]').inputValue()})`);
    // neuer Punkt per Klick
    await feld.locator('[data-bap-eintrag="0"] input').first().click();
    await tippe(admin, fimg, 85, 85);
    pruef(await warte(async () => (await feld.locator('[data-bap-punkt]').count()) === 4), 'Klick aufs Bild: neue Stelle');
    // Punkt ziehen
    const xVor = Number(await feld.locator('input[name$=".0.x"]').inputValue());
    const pk = feld.locator('[data-bap-punkt="0"]');
    const a = await mitte(pk); const r = await fimg.boundingBox();
    await admin.mouse.move(a.x, a.y); await admin.mouse.down();
    for (let i = 1; i <= 6; i++) await admin.mouse.move(a.x + (r.width * 0.1 * i) / 6, a.y);
    await admin.mouse.up();
    const xNach = Number(await feld.locator('input[name$=".0.x"]').inputValue());
    pruef(Math.abs(xNach - xVor - 10) < 1.5, `Punkt gezogen: x ${xVor} → ${xNach}`);
    await pk.focus();
    await admin.keyboard.press('ArrowDown');
    pruef(Number(await feld.locator('input[name$=".0.y"]').inputValue()) === 41, 'Pfeiltaste: y + 1');
    await admin.waitForTimeout(300);
    await bild(admin, feld, '12-baukasten-punkte-setzen.png');
    await admin.screenshot({ path: path.join(SHOTS, 'p183-baukasten.png') });
    if (alexOk) try { fs.copyFileSync(path.join(SHOTS, 'p183-baukasten.png'), ALEX + '13-baukasten-gesamt.png'); } catch { /* egal */ }
    // gespeichert? (der Baukasten speichert von selbst)
    pruef(await warte(async () => sql(`select x->'stellen'->2->>'y' from stoff_seite, jsonb_array_elements(bloecke) x where ${SEITE_SQL} and x->>'id' = 'p183-ba1'`) === '6', 20000), 'gespeichert: Zellwand hat jetzt einen Platz');

    console.log('7 Schalter aus');
    for (const k of KEYS) await stufe(admin, k, 'aus');
    await s.goto(B + SEITE);
    await s.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await s.locator('section[data-bild-antippen], section[data-bilder-quiz]').count()) === 0, 'aus: keine interaktiven Bilder-Bausteine');
    const e1 = s.locator('.fb-ersatz[data-ersatz="bild_antippen"]').first();
    pruef((await e1.locator('img').count()) === 1 && (await e1.locator('ol li').count()) >= 3 && (await e1.innerText()).includes('Zellkern – P183 Steuerzentrale'), 'aus: Bild + nummerierte Liste');
    const e2 = s.locator('.fb-ersatz[data-ersatz="bilder_quiz"]');
    pruef((await e2.count()) === 1 && (await e2.innerText()).includes('Lösung: B') && (await e2.locator('img').count()) === 3, 'aus: Fragen mit Bildern und Lösung');
    await bild(s, e1, '14-schalter-aus-ersatz.png');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p183-ba1"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    const pal2 = await palette(admin);
    pruef(!pal2.includes('bild_antippen') && !pal2.includes('bilder_quiz'), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    materialWeg();
    try { fs.unlinkSync(path.join(UPLOAD, DATEI)); } catch { /* schon weg */ }
    for (const k of KEYS) {
      if (VORHER[k]) sql(`update funktion_schalter set stufe = '${VORHER[k]}' where schluessel = '${k}'`);
      else sql(`delete from funktion_schalter where schluessel = '${k}'`);
    }
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();

// Gemeinsame Hilfen für p192–p195 und p199 („Gemeinsam lernen“, Schalter gemeinsam_lernen, Seite /r/<code>, lib/lernraum*.ts).
// KI-Antworten: tests/e2e/mock.js (lernraumAntwort, erkannt an „Prepped-Lernraum: …“ im System-Prompt).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const K = 'gemeinsam_lernen';
const THEMA = 'biologie/genetik';

function test(nr) {
  let ok = 0, fail = 0;
  const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
  const stand = () => ({ ok, fail });
  return { pruef, stand };
}

const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
// Screenshots auch in einen zweiten Ordner (z. B. für die Abnahme): LERNRAUM_BILDER=/pfad
const shot = async (p, name, opt = {}) => {
  // oben anfangen: sonst liegt die feste Kopfleiste im Ganzseiten-Bild über dem Seitenkopf
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(250);
  const datei = path.join(SHOTS, `${name}.png`);
  await p.screenshot({ path: datei, fullPage: true, ...opt });
  if (process.env.LERNRAUM_BILDER) {
    fs.mkdirSync(process.env.LERNRAUM_BILDER, { recursive: true });
    fs.copyFileSync(datei, path.join(process.env.LERNRAUM_BILDER, `${name}.png`));
  }
};

async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function anmelden(p, n, pw) {
  await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login');
  await anmelden(p, n, pw);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { if (await f()) return true; } catch {} await new Promise((r) => setTimeout(r, 150)); } return false; };

async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p110)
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
const stufeVorher = () => sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
function stufeZurueck(vorher) {
  if (vorher) sql(`update funktion_schalter set stufe = '${vorher}' where schluessel = '${K}'`);
  else sql(`delete from funktion_schalter where schluessel = '${K}'`);
}

const uid = (name) => sql(`select id from "user" where username = '${name}'`);
/** alle Räume der Test-Personen weg (Antworten und Mitglieder gehen mit), Ergebnisse auch */
function aufraeumen() {
  sql(`delete from lernraum where ersteller_id in (select id from "user" where username in ('schueler.a','schueler.c','lehrerin','lehrer.b'))`);
  sql(`delete from lernraum_ergebnis where user_id in (select id from "user" where username in ('schueler.a','schueler.c','lehrerin','lehrer.b'))`);
  // KI-Kosten der Test-Personen zurück: andere Tests davor (Tutor, Bauen …) brauchen das Monatsbudget von 1 $ sonst auf,
  // und „Raum starten“ bleibt gesperrt (in der CI laufen viele Tests hintereinander auf derselben Datenbank)
  sql(`delete from ki_nutzung where user_id in (select id from "user" where username in ('schueler.a','schueler.c','lehrerin','lehrer.b'))`);
  sql(`delete from rate_limit`);
}

/** Auf der Themenseite Modus wählen und „Raum starten“ → /r/<code>; gibt den Code (ohne Strich) zurück */
async function raumStarten(p, modus, thema = THEMA) {
  await p.goto(B + '/' + thema);
  const karte = p.locator('[data-test="gemeinsam-karte"]');
  await karte.waitFor({ timeout: 10000 });
  await karte.locator(`.gl-modus[data-modus="${modus}"]`).click();
  await karte.locator('[data-test="raum-starten"]').click();
  await p.waitForURL((u) => /^\/r\/[A-Z0-9]{6}$/.test(u.pathname), { timeout: 15000 });
  return new URL(p.url()).pathname.slice(3);
}
/** Aufgaben fertig (die KI baut nach dem Anlegen im Hintergrund) */
const inhaltFertig = (p) => p.locator('[data-test="inhalt-fertig"]').waitFor({ timeout: 30000 });

/** Zweite Person: Link öffnen, anklopfen; erste Person lässt sie herein */
async function hereinholen(ersteller, gast, code, vorname) {
  await gast.goto(B + '/r/' + code);
  await gast.locator('[data-test="anklopfen"]').click();
  await gast.locator('[data-test="raum-klopft"]').waitFor({ timeout: 10000 });
  const zeile = ersteller.locator(`[data-klopft="${vorname}"]`);
  await zeile.waitFor({ timeout: 10000 });
  await zeile.locator('[data-test="reinlassen"]').click();
  await gast.locator('[data-test="raum-wartet"]').waitFor({ timeout: 10000 });
}
/** Ersteller: „Los geht's“, alle sehen den Modus */
async function losgehen(ersteller, andere, sel) {
  await ersteller.locator('[data-test="raum-los"]').click();
  for (const p of [ersteller, ...andere]) await p.locator(sel).first().waitFor({ timeout: 10000 });
}

/** Beim Abbruch: Bild und Text jeder offenen Seite (tests/e2e/shots/<nr>-abbruch-<i>.png) */
async function abbruch(nr, seiten) {
  for (const [i, p] of seiten.entries()) {
    try {
      if (p.isClosed()) continue;
      await p.screenshot({ path: path.join(SHOTS, `${nr}-abbruch-${i}.png`), fullPage: true });
      console.log(`  [${i}] ${p.url()}\n    ` + (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 600));
    } catch {}
  }
}

const keinUeberlauf = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

module.exports = { B, K, THEMA, DB, test, sql, shot, neu, anmelden, login, warte, stufe, stufeVorher, stufeZurueck, uid, aufraeumen, raumStarten, inhaltFertig, abbruch, hereinholen, losgehen, keinUeberlauf };
